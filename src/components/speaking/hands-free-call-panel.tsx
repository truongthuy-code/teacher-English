"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  RotateCcw,
  Send,
  Turtle,
  Volume2,
  Waves,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import {
  getBrowserSpeechRecognitionCtor,
  isSpeechToTextSupported,
  mapMicErrorToVietnamese,
} from "@/services/speech/voice-recorder-service";

export type LiveCallPhase =
  | "idle"
  | "ai_speaking"
  | "listening"
  | "thinking"
  | "paused";

export interface LiveCallTurnResult {
  replyText: string;
  suggestedSpeed: number;
  isVietnameseHelpTurn?: boolean;
  repeatTargetEnglish?: string;
}

interface HandsFreeCallPanelProps {
  lang?: string;
  isBeginnerMode?: boolean;
  sessionEnded?: boolean;
  openingMessage?: { text: string; suggestedSpeed: number } | null;
  aiRoleLabel: string;
  autoStartSignal: number;
  quickStarterPhrase?: string;
  onCallActiveChange?: (active: boolean) => void;
  onEndSession?: () => void;
  onSubmitTurn: (payload: {
    text: string;
    inputMethod: "voice" | "text";
    durationSeconds: number;
    spokenLanguage?: "en" | "vi" | "auto";
  }) => Promise<LiveCallTurnResult | null>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<{
          isFinal: boolean;
          0: { transcript: string };
        }>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export function HandsFreeCallPanel({
  lang = "en-US",
  isBeginnerMode = false,
  sessionEnded = false,
  openingMessage,
  aiRoleLabel,
  autoStartSignal,
  quickStarterPhrase,
  onCallActiveChange,
  onEndSession,
  onSubmitTurn,
}: HandsFreeCallPanelProps) {
  const [phase, setPhase] = useState<LiveCallPhase>("idle");
  const [listenLang, setListenLang] = useState<"en" | "vi">("en");
  const [repeatPromptEn, setRepeatPromptEn] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [aiSpeakingText, setAiSpeakingText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sttSupported, setSttSupported] = useState(true);
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textDraft, setTextDraft] = useState("");

  // Mutable refs to keep async callbacks 100% synchronized without stale closures
  const phaseRef = useRef<LiveCallPhase>("idle");
  const listenLangRef = useRef<"en" | "vi">("en");
  const callActiveRef = useRef<boolean>(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const ttsWatchdogRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const finalBufferRef = useRef<string>("");
  const interimBufferRef = useRef<string>("");
  const listenStartedAtRef = useRef<number>(0);
  const submittingRef = useRef<boolean>(false);

  const onSubmitTurnRef = useRef(onSubmitTurn);
  const onCallActiveChangeRef = useRef(onCallActiveChange);
  const langRef = useRef(lang);
  const isBeginnerRef = useRef(isBeginnerMode);
  const openingRef = useRef(openingMessage);

  onSubmitTurnRef.current = onSubmitTurn;
  onCallActiveChangeRef.current = onCallActiveChange;
  langRef.current = lang;
  isBeginnerRef.current = isBeginnerMode;
  openingRef.current = openingMessage;

  const updatePhase = useCallback((next: LiveCallPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const updateListenLang = useCallback((next: "en" | "vi") => {
    listenLangRef.current = next;
    setListenLang(next);
  }, []);

  const clearAllTimers = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (ttsWatchdogRef.current !== null) {
      window.clearTimeout(ttsWatchdogRef.current);
      ttsWatchdogRef.current = null;
    }
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const stopRecognitionSafe = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // Ignore browser abort race
      }
    }
  }, []);

  const teardownCall = useCallback(
    (nextPhase: "idle" | "paused") => {
      callActiveRef.current = false;
      submittingRef.current = false;
      clearAllTimers();
      stopRecognitionSafe();
      audioService.stop();
      finalBufferRef.current = "";
      interimBufferRef.current = "";
      setLiveTranscript("");
      setAiSpeakingText("");
      updateListenLang("en");
      updatePhase(nextPhase);
      onCallActiveChangeRef.current?.(false);
    },
    [clearAllTimers, stopRecognitionSafe, updateListenLang, updatePhase]
  );

  // Forward declarations via refs so listening <-> thinking <-> ai_speaking loop cleanly
  const startListeningLoopRef = useRef<(targetLang?: "en" | "vi") => void>(
    () => {}
  );
  const speakAndThenListenRef = useRef<
    (text: string, speed?: number, nextListenLang?: "en" | "vi") => void
  >(() => {});

  const commitSpokenTurn = useCallback(async () => {
    if (submittingRef.current || !callActiveRef.current) return;
    const combined = `${finalBufferRef.current} ${interimBufferRef.current}`
      .replace(/\s+/g, " ")
      .trim();

    if (!combined) return;

    const spokenLang = listenLangRef.current;
    submittingRef.current = true;
    clearAllTimers();
    stopRecognitionSafe();

    const durationSec = Math.max(
      1,
      Math.round((Date.now() - listenStartedAtRef.current) / 1000)
    );
    finalBufferRef.current = "";
    interimBufferRef.current = "";
    setLiveTranscript(combined);
    updatePhase("thinking");

    try {
      const result = await onSubmitTurnRef.current({
        text: combined,
        inputMethod: "voice",
        durationSeconds: durationSec,
        spokenLanguage: spokenLang,
      });

      submittingRef.current = false;
      setLiveTranscript("");

      if (!callActiveRef.current) return;

      if (result) {
        if (result.isVietnameseHelpTurn && result.repeatTargetEnglish) {
          // Vietnamese rescue turn: show the suggested English sentence prominently,
          // speak ONLY the pure English sentence clearly, then auto-open English mic for the teacher to repeat!
          setRepeatPromptEn(result.repeatTargetEnglish);
          speakAndThenListenRef.current(
            result.repeatTargetEnglish,
            Math.min(result.suggestedSpeed, isBeginnerRef.current ? 0.78 : 0.88),
            "en"
          );
        } else {
          // Normal English turn completed: clear any prior repeat card and continue live conversation!
          setRepeatPromptEn(null);
          if (result.replyText) {
            speakAndThenListenRef.current(
              result.replyText,
              result.suggestedSpeed,
              "en"
            );
          } else {
            startListeningLoopRef.current("en");
          }
        }
      } else {
        restartTimerRef.current = window.setTimeout(() => {
          if (callActiveRef.current) startListeningLoopRef.current("en");
        }, 900);
      }
    } catch {
      submittingRef.current = false;
      setLiveTranscript("");
      if (callActiveRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          if (callActiveRef.current) startListeningLoopRef.current("en");
        }, 900);
      }
    }
  }, [clearAllTimers, stopRecognitionSafe, updatePhase]);

  const startListeningLoop = useCallback(
    (targetLang: "en" | "vi" = "en") => {
      if (!callActiveRef.current) return;
      clearAllTimers();
      stopRecognitionSafe();
      audioService.stop();
      updateListenLang(targetLang);

      const Ctor = getBrowserSpeechRecognitionCtor();
      if (!Ctor) {
        setSttSupported(false);
        setShowTextFallback(true);
        setErrorMsg(
          "Trình duyệt này chưa hỗ trợ nhận diện giọng nói rảnh tay (Web Speech API). Hãy mở bằng Chrome / Edge hoặc nhập tin nhắn bên dưới."
        );
        updatePhase("paused");
        callActiveRef.current = false;
        onCallActiveChangeRef.current?.(false);
        return;
      }

      finalBufferRef.current = "";
      interimBufferRef.current = "";
      listenStartedAtRef.current = Date.now();
      setLiveTranscript("");
      setAiSpeakingText("");
      setErrorMsg(null);
      updatePhase("listening");

      // Give a comfortable natural pause window (2.2s for beginners / 1.85s for Vietnamese / 1.65s for English)
      const silenceWindowMs =
        targetLang === "vi"
          ? 1_850
          : isBeginnerRef.current
            ? 2_200
            : 1_650;

      try {
        const rec = new Ctor() as unknown as BrowserSpeechRecognition;
        rec.lang = targetLang === "vi" ? "vi-VN" : langRef.current || "en-US";
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onresult = (event) => {
          if (!callActiveRef.current || phaseRef.current !== "listening") return;

          let newFinal = finalBufferRef.current;
          let currentInterim = "";

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const item = event.results[i];
            const piece = item[0]?.transcript ?? "";
            if (item.isFinal) {
              newFinal = `${newFinal} ${piece}`.trim();
            } else {
              currentInterim = `${currentInterim} ${piece}`.trim();
            }
          }

          finalBufferRef.current = newFinal;
          interimBufferRef.current = currentInterim;

          const display = `${newFinal} ${currentInterim}`
            .replace(/\s+/g, " ")
            .trim();
          setLiveTranscript(display);

          if (display) {
            if (silenceTimerRef.current !== null) {
              window.clearTimeout(silenceTimerRef.current);
            }
            silenceTimerRef.current = window.setTimeout(() => {
              void commitSpokenTurn();
            }, silenceWindowMs);
          }
        };

        rec.onerror = (event) => {
          if (!callActiveRef.current) return;
          if (event.error === "no-speech" || event.error === "aborted") {
            return;
          }
          if (
            event.error === "not-allowed" ||
            event.error === "service-not-allowed"
          ) {
            setErrorMsg(
              "Trình duyệt đang chặn quyền Microphone. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Microphone → bấm Bắt đầu gọi lại."
            );
            teardownCall("paused");
            return;
          }
          if (event.error === "audio-capture") {
            setErrorMsg(
              "Không tìm thấy microphone khả dụng. Hãy kiểm tra tai nghe/micro của bạn."
            );
            teardownCall("paused");
          }
        };

        rec.onend = () => {
          if (!callActiveRef.current || phaseRef.current !== "listening") return;
          const buffered =
            `${finalBufferRef.current} ${interimBufferRef.current}`
              .replace(/\s+/g, " ")
              .trim();
          if (buffered) {
            void commitSpokenTurn();
            return;
          }
          restartTimerRef.current = window.setTimeout(() => {
            if (callActiveRef.current && phaseRef.current === "listening") {
              startListeningLoopRef.current(listenLangRef.current);
            }
          }, 260);
        };

        recognitionRef.current = rec;
        rec.start();
      } catch (err) {
        const mapped = mapMicErrorToVietnamese(err);
        setErrorMsg(mapped.message);
        teardownCall("paused");
      }
    },
    [
      clearAllTimers,
      stopRecognitionSafe,
      updateListenLang,
      updatePhase,
      commitSpokenTurn,
      teardownCall,
    ]
  );

  const speakAndThenListen = useCallback(
    (text: string, speed?: number, nextListenLang: "en" | "vi" = "en") => {
      if (!callActiveRef.current) return;
      clearAllTimers();
      stopRecognitionSafe();
      setAiSpeakingText(text);
      updatePhase("ai_speaking");

      let transitioned = false;
      const moveToListening = () => {
        if (transitioned || !callActiveRef.current) return;
        transitioned = true;
        if (ttsWatchdogRef.current !== null) {
          window.clearTimeout(ttsWatchdogRef.current);
          ttsWatchdogRef.current = null;
        }
        // 350ms echo-guard delay so the mic never captures the tail of speaker TTS audio
        restartTimerRef.current = window.setTimeout(() => {
          if (callActiveRef.current && phaseRef.current === "ai_speaking") {
            startListeningLoopRef.current(nextListenLang);
          }
        }, 350);
      };

      const startedTts = audioService.play(text, {
        lang: langRef.current || "en-US",
        rate: speed ?? (isBeginnerRef.current ? 0.78 : 0.92),
        onEnd: moveToListening,
        onError: moveToListening,
      });

      if (!startedTts) {
        moveToListening();
        return;
      }

      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      const watchdogMs = Math.min(25_000, Math.max(4_500, wordCount * 680 + 2_500));
      ttsWatchdogRef.current = window.setTimeout(moveToListening, watchdogMs);
    },
    [clearAllTimers, stopRecognitionSafe, updatePhase]
  );

  startListeningLoopRef.current = startListeningLoop;
  speakAndThenListenRef.current = speakAndThenListen;

  const handleStartHandsFreeCall = useCallback(
    async (speakOpener: boolean, initialLang: "en" | "vi" = "en") => {
      setErrorMsg(null);
      if (!isSpeechToTextSupported()) {
        setSttSupported(false);
        setShowTextFallback(true);
        setErrorMsg(
          "Trình duyệt này chưa hỗ trợ đàm thoại rảnh tay (Web Speech API). Bạn hãy dùng Chrome hoặc Edge để nói trực tiếp không cần bấm nút, hoặc nhập tin nhắn bên dưới."
        );
        return;
      }

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          stream.getTracks().forEach((t) => t.stop());
        } catch (err) {
          const mapped = mapMicErrorToVietnamese(err);
          setErrorMsg(mapped.message);
          return;
        }
      }

      callActiveRef.current = true;
      onCallActiveChangeRef.current?.(true);

      const opener = openingRef.current;
      if (speakOpener && initialLang === "en" && opener?.text) {
        speakAndThenListenRef.current(opener.text, opener.suggestedSpeed, "en");
      } else {
        startListeningLoopRef.current(initialLang);
      }
    },
    []
  );

  const handleSpeakVietnameseHelp = useCallback(() => {
    if (!callActiveRef.current) {
      void handleStartHandsFreeCall(false, "vi");
      return;
    }
    startListeningLoopRef.current("vi");
  }, [handleStartHandsFreeCall]);

  // Check browser support & clean up on unmount
  useEffect(() => {
    setSttSupported(isSpeechToTextSupported());
    return () => {
      callActiveRef.current = false;
      clearAllTimers();
      stopRecognitionSafe();
      audioService.stop();
    };
  }, [clearAllTimers, stopRecognitionSafe]);

  // Stop the live call automatically when the 3/5/10-minute session ends
  useEffect(() => {
    if (sessionEnded && callActiveRef.current) {
      teardownCall("idle");
    }
  }, [sessionEnded, teardownCall]);

  // Triggered when the teacher clicks "Gọi thoại trực tiếp ngay (3/5/10 phút)"
  const lastSignalRef = useRef(autoStartSignal);
  useEffect(() => {
    if (autoStartSignal > 0 && autoStartSignal !== lastSignalRef.current) {
      lastSignalRef.current = autoStartSignal;
      setRepeatPromptEn(null);
      void handleStartHandsFreeCall(true, "en");
    }
  }, [autoStartSignal, handleStartHandsFreeCall]);

  const handleTextSend = async () => {
    const clean = textDraft.trim();
    if (!clean || phase === "thinking") return;
    setTextDraft("");
    const wasActive = callActiveRef.current;
    if (wasActive) {
      clearAllTimers();
      stopRecognitionSafe();
    }
    updatePhase("thinking");
    const result = await onSubmitTurnRef.current({
      text: clean,
      inputMethod: "text",
      durationSeconds: 0,
      spokenLanguage: "auto",
    });

    if (result?.isVietnameseHelpTurn && result.repeatTargetEnglish) {
      setRepeatPromptEn(result.repeatTargetEnglish);
      if (wasActive && callActiveRef.current) {
        speakAndThenListenRef.current(
          result.repeatTargetEnglish,
          Math.min(result.suggestedSpeed, 0.85),
          "en"
        );
      } else {
        audioService.play(result.repeatTargetEnglish, {
          lang: langRef.current || "en-US",
          rate: Math.min(result.suggestedSpeed, 0.85),
        });
        updatePhase("idle");
      }
      return;
    }

    setRepeatPromptEn(null);
    if (wasActive && callActiveRef.current) {
      if (result?.replyText) {
        speakAndThenListenRef.current(
          result.replyText,
          result.suggestedSpeed,
          "en"
        );
      } else {
        startListeningLoopRef.current("en");
      }
    } else {
      updatePhase("idle");
    }
  };

  const isCallRunning =
    phase === "ai_speaking" || phase === "listening" || phase === "thinking";
  const isListeningVietnamese = phase === "listening" && listenLang === "vi";

  return (
    <div className="space-y-3 rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/40 p-4 shadow-xs sm:p-5">
      {/* Header status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              isListeningVietnamese
                ? "warning"
                : phase === "listening"
                  ? "success"
                  : phase === "ai_speaking" || phase === "thinking"
                    ? "core"
                    : "outline"
            }
          >
            {isListeningVietnamese
              ? "Đang nghe Tiếng Việt (AI sẽ dịch sang Tiếng Anh)"
              : phase === "listening"
                ? "Đang nghe Tiếng Anh (Rảnh tay)"
                : phase === "ai_speaking"
                  ? `${aiRoleLabel.split("(")[0].trim()} đang nói...`
                  : phase === "thinking"
                    ? "AI đang xử lý..."
                    : phase === "paused"
                      ? "Đang tạm dừng cuộc gọi"
                      : "Gọi thoại trực tiếp (Không cần bấm gửi)"}
          </Badge>
          {isCallRunning ? (
            <span className="text-[11px] font-medium text-emerald-700">
              Bí từ có thể bấm nói Tiếng Việt bất cứ lúc nào
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setShowTextFallback((prev) => !prev)}
          className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-blue-700 hover:underline"
        >
          {showTextFallback ? "Ẩn ô gõ chữ" : "Hoặc gõ chữ (Anh / Việt)"}
        </button>
      </div>

      {/* Repeat-After-Me Highlight Card (appears whenever teacher asks in Vietnamese) */}
      {repeatPromptEn ? (
        <div className="rounded-xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-blue-50/60 p-3.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
                Câu Tiếng Anh gợi ý cho ý bạn vừa nói — Hãy đọc lại câu này!
              </p>
              <p className="text-base font-extrabold leading-snug text-blue-900 sm:text-lg">
                &ldquo;{repeatPromptEn}&rdquo;
              </p>
              <p className="text-[11px] text-slate-600">
                Micro đã tự chuyển lại sang Tiếng Anh — bạn chỉ cần đọc to câu trên, AI sẽ nghe và tiếp tục cuộc hội thoại.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRepeatPromptEn(null)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Đóng thẻ gợi ý"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 px-2.5 text-xs"
              onClick={() => {
                if (callActiveRef.current) {
                  speakAndThenListen(repeatPromptEn, 0.9, "en");
                } else {
                  audioService.playNormal(repeatPromptEn, { lang });
                }
              }}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Nghe lại (1.0x)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 bg-white px-2.5 text-xs"
              onClick={() => {
                if (callActiveRef.current) {
                  speakAndThenListen(repeatPromptEn, 0.7, "en");
                } else {
                  audioService.playSlow(repeatPromptEn, { lang });
                }
              }}
            >
              <Turtle className="h-3.5 w-3.5 text-blue-600" />
              Nghe chậm (0.7x)
            </Button>
          </div>
        </div>
      ) : null}

      {/* Error alert if mic permission or browser unsupported */}
      {errorMsg ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{errorMsg}</p>
        </div>
      ) : null}

      {/* Main Live Call Orb & Controls */}
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white px-4 py-6 text-center">
        {phase === "idle" || phase === "paused" ? (
          <>
            <button
              type="button"
              disabled={sessionEnded || !sttSupported}
              onClick={() =>
                void handleStartHandsFreeCall(phase === "idle", "en")
              }
              className={cn(
                "group relative flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition-all active:scale-95 disabled:opacity-50",
                "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
              )}
              aria-label="Bắt đầu gọi thoại trực tiếp với AI"
            >
              <Phone className="h-10 w-10 transition-transform group-hover:scale-105" />
            </button>
            <p className="mt-3.5 text-sm font-bold text-slate-900">
              {phase === "paused"
                ? "Nhấn để tiếp tục trò chuyện trực tiếp với AI"
                : "Nhấn 1 lần để nói chuyện trực tiếp với AI (Rảnh tay)"}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              AI tự mở lời bằng giọng nói và tự bật Micro nghe bạn. Khi bí từ tiếng Anh, bạn chỉ cần bấm nút{" "}
              <strong className="text-amber-700">Nói Tiếng Việt để AI gợi ý</strong> bên dưới — AI sẽ hiểu, dịch sang tiếng Anh và đọc mẫu để bạn nói lại!
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={sessionEnded || !sttSupported}
                onClick={handleSpeakVietnameseHelp}
                className="border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
              >
                <Languages className="h-3.5 w-3.5 text-amber-600" />
                Bí từ? Nói Tiếng Việt để AI gợi ý câu Tiếng Anh
              </Button>
            </div>
          </>
        ) : phase === "ai_speaking" ? (
          <>
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg ring-8 ring-blue-100">
              <Volume2 className="h-10 w-10 animate-pulse" />
            </div>
            <p className="mt-3.5 text-sm font-bold text-blue-800">
              {repeatPromptEn
                ? "AI đang đọc mẫu câu Tiếng Anh để bạn nói lại..."
                : `${aiRoleLabel.split("(")[0].trim()} đang nói...`}
            </p>
            {aiSpeakingText ? (
              <p className="mt-1 max-w-lg text-xs italic text-slate-600">
                &ldquo;{aiSpeakingText}&rdquo;
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => startListeningLoop("en")}
              >
                <Mic className="h-3.5 w-3.5" />
                Nói Tiếng Anh ngay
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSpeakVietnameseHelp}
                className="border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
              >
                <Languages className="h-3.5 w-3.5 text-amber-600" />
                Bí từ? Nói Tiếng Việt
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => teardownCall("paused")}
              >
                <Pause className="h-3.5 w-3.5" />
                Tạm dừng
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => {
                  teardownCall("idle");
                  onEndSession?.();
                }}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                Kết thúc
              </Button>
            </div>
          </>
        ) : phase === "listening" ? (
          <>
            <div
              className={cn(
                "relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-lg ring-8",
                isListeningVietnamese
                  ? "bg-amber-500 ring-amber-100"
                  : "bg-emerald-600 ring-emerald-100"
              )}
            >
              <span
                className={cn(
                  "absolute inset-0 animate-ping rounded-full",
                  isListeningVietnamese
                    ? "bg-amber-400/40"
                    : "bg-emerald-400/40"
                )}
              />
              {isListeningVietnamese ? (
                <Languages className="relative h-10 w-10" />
              ) : (
                <Mic className="relative h-10 w-10" />
              )}
            </div>
            <p
              className={cn(
                "mt-3.5 flex items-center gap-1.5 text-sm font-bold",
                isListeningVietnamese ? "text-amber-800" : "text-emerald-700"
              )}
            >
              <Waves className="h-4 w-4 animate-pulse" />
              {isListeningVietnamese
                ? "Đang nghe Tiếng Việt — hãy nói ý bạn muốn diễn đạt!"
                : repeatPromptEn
                  ? "Hãy đọc to lại câu Tiếng Anh gợi ý ở trên!"
                  : "Đang nghe bạn nói Tiếng Anh — hãy nói tự nhiên!"}
            </p>
            <div
              className={cn(
                "mt-2 min-h-[44px] w-full max-w-xl rounded-lg border px-3 py-2 text-sm text-slate-900",
                isListeningVietnamese
                  ? "border-amber-200 bg-amber-50/70"
                  : "border-emerald-200 bg-emerald-50/60"
              )}
            >
              {liveTranscript ? (
                <span>{liveTranscript}</span>
              ) : (
                <span className="text-xs italic text-slate-400">
                  {isListeningVietnamese
                    ? '(Ví dụ: "Tôi muốn nói là học sinh của tôi rất thích thực hành trên máy tính" — AI sẽ dịch sang tiếng Anh để bạn đọc lại)'
                    : "(Micro đang mở sẵn... hãy nói tiếng Anh, AI tự phản hồi khi bạn dừng câu)"}
                </span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {liveTranscript ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void commitSpokenTurn()}
                >
                  <Send className="h-3.5 w-3.5" />
                  {isListeningVietnamese
                    ? "Dịch câu này sang Tiếng Anh"
                    : "Phản hồi ngay"}
                </Button>
              ) : null}

              {isListeningVietnamese ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => startListeningLoop("en")}
                >
                  <Mic className="h-3.5 w-3.5" />
                  Quay lại nói Tiếng Anh
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSpeakVietnameseHelp}
                  className="border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                >
                  <Languages className="h-3.5 w-3.5 text-amber-600" />
                  Bí từ? Nói Tiếng Việt để AI gợi ý
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => teardownCall("paused")}
              >
                <MicOff className="h-3.5 w-3.5" />
                Tạm dừng micro
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => {
                  teardownCall("idle");
                  onEndSession?.();
                }}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                Kết thúc
              </Button>
            </div>
          </>
        ) : (
          /* thinking */
          <>
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg ring-8 ring-indigo-100">
              <Loader2 className="h-10 w-10 animate-spin" />
            </div>
            <p className="mt-3.5 text-sm font-bold text-indigo-800">
              {listenLang === "vi"
                ? "AI đang chuyển ý Tiếng Việt của bạn sang câu Tiếng Anh tự nhiên..."
                : "AI đang lắng nghe và chuẩn bị phản hồi..."}
            </p>
            {liveTranscript ? (
              <p className="mt-1 max-w-lg text-xs text-slate-500">
                Bạn vừa nói: &ldquo;{liveTranscript}&rdquo;
              </p>
            ) : null}
            <div className="mt-4 flex justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => {
                  teardownCall("idle");
                  onEndSession?.();
                }}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                Kết thúc cuộc gọi
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Optional compact text fallback (supports BOTH English and Vietnamese!) */}
      {showTextFallback ? (
        <div className="space-y-2 border-t border-slate-200/80 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              Gõ Tiếng Anh hoặc Tiếng Việt (nếu gõ Tiếng Việt, AI sẽ gợi ý câu Tiếng Anh để bạn đọc lại)
            </span>
            {quickStarterPhrase ? (
              <button
                type="button"
                onClick={() => setTextDraft(quickStarterPhrase)}
                className="text-[11px] font-semibold text-blue-600 hover:underline"
              >
                Điền gợi ý mẫu
              </button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleTextSend();
                }
              }}
              placeholder="Gõ tiếng Anh, hoặc gõ tiếng Việt khi bạn bí từ..."
              className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <Button
              type="button"
              size="sm"
              disabled={!textDraft.trim() || phase === "thinking"}
              onClick={() => void handleTextSend()}
              className="h-10 px-4"
            >
              <Play className="h-3.5 w-3.5" />
              Gửi
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
