"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Send,
  Volume2,
  Waves,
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
  const [liveTranscript, setLiveTranscript] = useState("");
  const [aiSpeakingText, setAiSpeakingText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sttSupported, setSttSupported] = useState(true);
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textDraft, setTextDraft] = useState("");

  // Mutable refs to keep async callbacks 100% synchronized without stale closures
  const phaseRef = useRef<LiveCallPhase>("idle");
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
      updatePhase(nextPhase);
      onCallActiveChangeRef.current?.(false);
    },
    [clearAllTimers, stopRecognitionSafe, updatePhase]
  );

  // Forward declarations via refs so listening <-> thinking <-> ai_speaking loop cleanly
  const startListeningLoopRef = useRef<() => void>(() => {});
  const speakAndThenListenRef = useRef<(text: string, speed?: number) => void>(
    () => {}
  );

  const commitSpokenTurn = useCallback(async () => {
    if (submittingRef.current || !callActiveRef.current) return;
    const combined = `${finalBufferRef.current} ${interimBufferRef.current}`
      .replace(/\s+/g, " ")
      .trim();

    if (!combined) return;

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
      });

      submittingRef.current = false;
      setLiveTranscript("");

      if (!callActiveRef.current) return;

      if (result && result.replyText) {
        speakAndThenListenRef.current(result.replyText, result.suggestedSpeed);
      } else {
        // Error already displayed by parent — smoothly resume listening after short pause
        restartTimerRef.current = window.setTimeout(() => {
          if (callActiveRef.current) startListeningLoopRef.current();
        }, 900);
      }
    } catch {
      submittingRef.current = false;
      setLiveTranscript("");
      if (callActiveRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          if (callActiveRef.current) startListeningLoopRef.current();
        }, 900);
      }
    }
  }, [clearAllTimers, stopRecognitionSafe, updatePhase]);

  const startListeningLoop = useCallback(() => {
    if (!callActiveRef.current) return;
    clearAllTimers();
    stopRecognitionSafe();
    audioService.stop();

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

    const silenceWindowMs = isBeginnerRef.current ? 2_200 : 1_650;

    try {
      const rec = new Ctor() as unknown as BrowserSpeechRecognition;
      rec.lang = langRef.current || "en-US";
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

        const display = `${newFinal} ${currentInterim}`.replace(/\s+/g, " ").trim();
        setLiveTranscript(display);

        if (display) {
          if (silenceTimerRef.current !== null) {
            window.clearTimeout(silenceTimerRef.current);
          }
          // Auto-send smoothly after teacher finishes speaking and pauses naturally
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
        // Chrome automatically ends SpeechRecognition after ~8s of quiet thinking:
        // seamlessly restart listening while the hands-free call is active.
        restartTimerRef.current = window.setTimeout(() => {
          if (callActiveRef.current && phaseRef.current === "listening") {
            startListeningLoopRef.current();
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
  }, [
    clearAllTimers,
    stopRecognitionSafe,
    updatePhase,
    commitSpokenTurn,
    teardownCall,
  ]);

  const speakAndThenListen = useCallback(
    (text: string, speed?: number) => {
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
            startListeningLoopRef.current();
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

      // Chrome SpeechSynthesis occasionally skips `onend`: watchdog guarantees smooth continuation
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      const watchdogMs = Math.min(25_000, Math.max(4_500, wordCount * 680 + 2_500));
      ttsWatchdogRef.current = window.setTimeout(moveToListening, watchdogMs);
    },
    [clearAllTimers, stopRecognitionSafe, updatePhase]
  );

  startListeningLoopRef.current = startListeningLoop;
  speakAndThenListenRef.current = speakAndThenListen;

  const handleStartHandsFreeCall = useCallback(
    async (speakOpener: boolean) => {
      setErrorMsg(null);
      if (!isSpeechToTextSupported()) {
        setSttSupported(false);
        setShowTextFallback(true);
        setErrorMsg(
          "Trình duyệt này chưa hỗ trợ đàm thoại rảnh tay (Web Speech API). Bạn hãy dùng Chrome hoặc Edge để nói trực tiếp không cần bấm nút, hoặc nhập tin nhắn bên dưới."
        );
        return;
      }

      // Pre-warm microphone permission cleanly on user gesture so Chrome never stalls mid-call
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
      if (speakOpener && opener?.text) {
        speakAndThenListenRef.current(opener.text, opener.suggestedSpeed);
      } else {
        startListeningLoopRef.current();
      }
    },
    []
  );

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

  // Triggered when the teacher clicks "Bắt đầu phiên giao tiếp (3/5/10 phút)"
  const lastSignalRef = useRef(autoStartSignal);
  useEffect(() => {
    if (autoStartSignal > 0 && autoStartSignal !== lastSignalRef.current) {
      lastSignalRef.current = autoStartSignal;
      void handleStartHandsFreeCall(true);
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
    });
    if (wasActive && callActiveRef.current) {
      if (result?.replyText) {
        speakAndThenListenRef.current(result.replyText, result.suggestedSpeed);
      } else {
        startListeningLoopRef.current();
      }
    } else {
      updatePhase("idle");
    }
  };

  const isCallRunning =
    phase === "ai_speaking" || phase === "listening" || phase === "thinking";

  return (
    <div className="space-y-3 rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/40 p-4 shadow-xs sm:p-5">
      {/* Header status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              phase === "listening"
                ? "success"
                : phase === "ai_speaking" || phase === "thinking"
                  ? "core"
                  : "outline"
            }
          >
            {phase === "listening"
              ? "Đang nghe bạn nói (Rảnh tay)"
              : phase === "ai_speaking"
                ? `${aiRoleLabel.split("(")[0].trim()} đang nói...`
                : phase === "thinking"
                  ? "AI đang suy nghĩ..."
                  : phase === "paused"
                    ? "Đang tạm dừng cuộc gọi"
                    : "Gọi thoại trực tiếp (Không cần bấm gửi)"}
          </Badge>
          {isCallRunning ? (
            <span className="text-[11px] font-medium text-emerald-700">
              Tự động nghe → Tự động gửi → AI tự trả lời bằng giọng nói
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setShowTextFallback((prev) => !prev)}
          className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-blue-700 hover:underline"
        >
          {showTextFallback ? "Ẩn ô gõ chữ" : "Hoặc gõ chữ"}
        </button>
      </div>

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
                void handleStartHandsFreeCall(phase === "idle")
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
              Sau khi nhấn, AI sẽ tự mở lời bằng giọng nói và tự bật Micro nghe bạn trả lời. Bạn chỉ cần nói tự nhiên rồi dừng khoảng{" "}
              {isBeginnerMode ? "2 giây" : "1,6 giây"} — AI sẽ tự hiểu và đáp lại liên tục không cần bấm thêm nút nào.
            </p>
          </>
        ) : phase === "ai_speaking" ? (
          <>
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg ring-8 ring-blue-100">
              <Volume2 className="h-10 w-10 animate-pulse" />
            </div>
            <p className="mt-3.5 text-sm font-bold text-blue-800">
              {aiRoleLabel.split("(")[0].trim()} đang nói...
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
                onClick={() => startListeningLoop()}
              >
                <Mic className="h-3.5 w-3.5" />
                Ngắt lời AI để nói ngay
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
                Kết thúc cuộc gọi
              </Button>
            </div>
          </>
        ) : phase === "listening" ? (
          <>
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg ring-8 ring-emerald-100">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/40" />
              <Mic className="relative h-10 w-10" />
            </div>
            <p className="mt-3.5 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
              <Waves className="h-4 w-4 animate-pulse" />
              Đang nghe bạn nói — hãy nói tiếng Anh tự nhiên!
            </p>
            <div className="mt-2 min-h-[44px] w-full max-w-xl rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm text-slate-900">
              {liveTranscript ? (
                <span>{liveTranscript}</span>
              ) : (
                <span className="text-xs italic text-slate-400">
                  (Micro đang mở sẵn... hãy nói câu trả lời của bạn, AI tự phản hồi khi bạn dừng câu)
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
                  Phản hồi ngay
                </Button>
              ) : null}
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
                Kết thúc cuộc gọi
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
              AI đang lắng nghe và chuẩn bị phản hồi...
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

      {/* Optional compact text fallback (for quiet rooms or Firefox) */}
      {showTextFallback ? (
        <div className="space-y-2 border-t border-slate-200/80 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              Gõ tin nhắn nhanh (dự phòng khi không bật micro)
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
              placeholder="Nhập câu tiếng Anh và nhấn Enter..."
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
