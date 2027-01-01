"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import {
  isMediaRecorderSupported,
  isSpeechToTextSupported,
  queryMicrophonePermission,
  VoiceRecorderSession,
  type MicPermissionState,
} from "@/services/speech/voice-recorder-service";

interface VoiceRecorderPanelProps {
  lang?: string;
  disabled?: boolean;
  isSubmitting?: boolean;
  autoSendOnStop?: boolean;
  placeholder?: string;
  quickStarterPhrase?: string;
  onRecordingStart?: () => void;
  onSubmitTurn: (payload: {
    text: string;
    inputMethod: "voice" | "text";
    durationSeconds: number;
    spokenLanguage?: "en" | "vi" | "auto";
  }) => void;
}

function formatTimer(seconds: number): string {
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function VoiceRecorderPanel({
  lang = "en-US",
  disabled = false,
  isSubmitting = false,
  autoSendOnStop = false,
  placeholder = "Nhấn nút Micro lớn để nói tiếng Anh, hoặc gõ trực tiếp câu trả lời vào đây...",
  quickStarterPhrase,
  onRecordingStart,
  onSubmitTurn,
}: VoiceRecorderPanelProps) {
  const sessionRef = useRef<VoiceRecorderSession | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const autoSendRef = useRef(autoSendOnStop);
  const onSubmitRef = useRef(onSubmitTurn);
  autoSendRef.current = autoSendOnStop;
  onSubmitRef.current = onSubmitTurn;

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [lastDurationSeconds, setLastDurationSeconds] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [isPlayingBack, setIsPlayingBack] = useState(false);

  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [inputMethod, setInputMethod] = useState<"voice" | "text">("text");
  const [voiceInputLang, setVoiceInputLang] = useState<"en" | "vi">("en");
  const voiceInputLangRef = useRef<"en" | "vi">("en");
  voiceInputLangRef.current = voiceInputLang;

  const [micPermission, setMicPermission] =
    useState<MicPermissionState>("unknown");
  const [sttSupported, setSttSupported] = useState(true);
  const [recorderSupported, setRecorderSupported] = useState(true);
  const [micError, setMicError] = useState<string | null>(null);

  useEffect(() => {
    setSttSupported(isSpeechToTextSupported());
    setRecorderSupported(isMediaRecorderSupported());
    void queryMicrophonePermission().then((state) => setMicPermission(state));

    return () => {
      sessionRef.current?.stopImmediate();
      playbackAudioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleStartRecording = async () => {
    if (disabled || isSubmitting || isRecording) return;
    audioService.stop();
    playbackAudioRef.current?.pause();
    setIsPlayingBack(false);
    setMicError(null);

    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }

    const session = new VoiceRecorderSession();
    sessionRef.current = session;
    setRecordingSeconds(0);
    setInterimTranscript("");

    const started = await session.start({
      lang: voiceInputLangRef.current === "vi" ? "vi-VN" : lang,
      onTranscriptUpdate: (finalText, interimText) => {
        if (finalText) {
          setTranscript(finalText);
          setInputMethod("voice");
        }
        setInterimTranscript(interimText);
      },
      onError: (message, perm) => {
        setMicError(message);
        if (perm) setMicPermission(perm);
      },
      onStopped: (result) => {
        setIsRecording(false);
        setInterimTranscript("");
        setLastDurationSeconds(result.durationSeconds);
        if (result.audioUrl) {
          setRecordedAudioUrl(result.audioUrl);
        }
        const finalClean = (result.transcript ?? "").replace(/\s+/g, " ").trim();
        if (finalClean) {
          if (autoSendRef.current) {
            onSubmitRef.current({
              text: finalClean,
              inputMethod: "voice",
              durationSeconds: result.durationSeconds,
              spokenLanguage: voiceInputLangRef.current,
            });
            setVoiceInputLang("en");
            setTranscript("");
            setLastDurationSeconds(0);
            setRecordingSeconds(0);
          } else {
            setTranscript(finalClean);
            setInputMethod("voice");
          }
        }
      },
    });

    if (started) {
      setMicPermission("granted");
      setIsRecording(true);
      setInputMethod("voice");
      onRecordingStart?.();
    }
  };

  const handleStopRecording = async () => {
    if (!isRecording || !sessionRef.current) return;
    await sessionRef.current.stop();
  };

  const handleTogglePlayback = () => {
    if (!recordedAudioUrl) return;
    if (isPlayingBack && playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      playbackAudioRef.current.currentTime = 0;
      setIsPlayingBack(false);
      return;
    }

    audioService.stop();
    const audio = new Audio(recordedAudioUrl);
    playbackAudioRef.current = audio;
    audio.onended = () => setIsPlayingBack(false);
    audio.onerror = () => setIsPlayingBack(false);
    setIsPlayingBack(true);
    void audio.play().catch(() => setIsPlayingBack(false));
  };

  const handleRetryAnswer = () => {
    if (isRecording && sessionRef.current) {
      sessionRef.current.stopImmediate();
      setIsRecording(false);
    }
    playbackAudioRef.current?.pause();
    setIsPlayingBack(false);
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
    setTranscript("");
    setInterimTranscript("");
    setRecordingSeconds(0);
    setLastDurationSeconds(0);
    setInputMethod("text");
    setMicError(null);
  };

  const handleSend = () => {
    const clean = [transcript, interimTranscript]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean || isSubmitting) return;

    if (isRecording && sessionRef.current) {
      sessionRef.current.stopImmediate();
      setIsRecording(false);
    }

    onSubmitTurn({
      text: clean,
      inputMethod,
      durationSeconds: inputMethod === "voice" ? lastDurationSeconds || recordingSeconds : 0,
      spokenLanguage: inputMethod === "voice" ? voiceInputLang : "auto",
    });
    setVoiceInputLang("en");

    setTranscript("");
    setInterimTranscript("");
    setLastDurationSeconds(0);
    setRecordingSeconds(0);
    setInputMethod("text");
  };

  const displayedTranscript = interimTranscript
    ? `${transcript}${transcript ? " " : ""}${interimTranscript}`
    : transcript;

  return (
    <div className="space-y-3.5 rounded-2xl border border-blue-200/80 bg-white p-4 shadow-sm sm:p-5">
      {/* Capability & Permission Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={isRecording ? "warning" : "core"}>
            {isRecording
              ? `● Đang ghi âm ${formatTimer(recordingSeconds)}`
              : "Giao diện giọng nói & văn bản"}
          </Badge>
          {!sttSupported ? (
            <Badge variant="outline" className="text-amber-700">
              Trình duyệt không có Web Speech-to-Text (chế độ ghi âm + gõ chữ)
            </Badge>
          ) : null}
          {!recorderSupported ? (
            <Badge variant="outline" className="text-slate-600">
              Không hỗ trợ MediaRecorder
            </Badge>
          ) : null}
        </div>

        {micPermission === "denied" ? (
          <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
            <ShieldAlert className="h-3.5 w-3.5" />
            Micro bị chặn quyền
          </span>
        ) : null}
      </div>

      {/* Microphone Permission / Runtime Error Banner */}
      {micError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs leading-relaxed text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{micError}</p>
        </div>
      ) : null}

      {/* Large Microphone Button + Playback / Stop / Retry Controls */}
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-5 text-center">
        <button
          type="button"
          disabled={disabled || isSubmitting}
          onClick={() =>
            void (isRecording ? handleStopRecording() : handleStartRecording())
          }
          aria-label={isRecording ? "Dừng ghi âm" : "Bắt đầu ghi âm giọng nói"}
          className={cn(
            "relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md transition-all focus-visible:outline-none focus-visible:ring-4 sm:h-20 sm:w-20",
            isRecording
              ? "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-200"
              : "bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-200",
            (disabled || isSubmitting) && "cursor-not-allowed opacity-60"
          )}
        >
          {isRecording ? (
            <Square className="h-7 w-7 fill-white" />
          ) : micPermission === "denied" ? (
            <MicOff className="h-8 w-8" />
          ) : (
            <Mic className="h-8 w-8" />
          )}
        </button>

        <div>
          <p className="text-sm font-semibold text-slate-900">
            {isRecording
              ? `Đang ghi âm (${formatTimer(recordingSeconds)}) — Hãy nói chậm, rõ ràng rồi nhấn Dừng`
              : "Nhấn nút Micro lớn để nói tiếng Anh trực tiếp"}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {sttSupported
              ? "Lời nói sẽ tự chuyển thành văn bản (Transcript) để bạn kiểm tra trước khi gửi cho AI."
              : "Bản ghi âm được lưu để bạn nghe lại; hãy gõ nội dung đã nói vào ô Transcript bên dưới."}
          </p>
        </div>

        {/* Voice Controls: Language Switch / Stop / Playback / Retry */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!isRecording ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setVoiceInputLang((prev) => (prev === "en" ? "vi" : "en"))
              }
              className={cn(
                voiceInputLang === "vi"
                  ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  : "bg-white text-slate-700"
              )}
            >
              <Languages className="h-3.5 w-3.5 text-amber-600" />
              {voiceInputLang === "vi"
                ? "Đang chọn: Nói Tiếng Việt để AI gợi ý"
                : "Bí từ? Chuyển sang nói Tiếng Việt"}
            </Button>
          ) : null}

          {isRecording ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void handleStopRecording()}
            >
              <Square className="h-3.5 w-3.5 fill-white" />
              Dừng ghi âm
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!recordedAudioUrl || isRecording}
            onClick={handleTogglePlayback}
            className="bg-white"
          >
            {isPlayingBack ? (
              <>
                <Square className="h-3.5 w-3.5 text-blue-600" />
                Dừng phát lại
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-blue-600" />
                Phát lại giọng của bạn
                {lastDurationSeconds > 0 ? ` (${lastDurationSeconds}s)` : ""}
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!displayedTranscript && !recordedAudioUrl && !isRecording}
            onClick={handleRetryAnswer}
            className="bg-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Trả lời lại
          </Button>
        </div>
      </div>

      {/* Transcript / Text Input Box */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="speaking-transcript-input"
            className="text-xs font-semibold text-slate-700"
          >
            Transcript / Câu trả lời của bạn (có thể chỉnh sửa hoặc gõ trực tiếp)
          </label>
          {quickStarterPhrase && !displayedTranscript ? (
            <button
              type="button"
              onClick={() => {
                setTranscript(quickStarterPhrase);
                setInputMethod("text");
              }}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Điền gợi ý mẫu để thử nhanh
            </button>
          ) : null}
        </div>

        <textarea
          id="speaking-transcript-input"
          rows={2}
          disabled={disabled || isSubmitting}
          value={displayedTranscript}
          onChange={(e) => {
            setTranscript(e.target.value);
            setInterimTranscript("");
            if (!recordedAudioUrl) setInputMethod("text");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && displayedTranscript.trim()) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            Nhấn <kbd className="rounded border px-1 py-0.5 font-mono">Enter</kbd>{" "}
            để gửi nhanh cho AI nhận xét
          </span>
          <Button
            type="button"
            size="default"
            disabled={disabled || isSubmitting || !displayedTranscript.trim()}
            onClick={handleSend}
            className="min-w-[165px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                AI đang nhận xét...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Gửi & Nhận phản hồi AI
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
