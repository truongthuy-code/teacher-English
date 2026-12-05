"use client";

export type MicPermissionState =
  | "unknown"
  | "granted"
  | "denied"
  | "unavailable";

export interface VoiceRecordingResult {
  transcript: string;
  audioUrl: string | null;
  durationSeconds: number;
  sttSupported: boolean;
  recorderSupported: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getBrowserSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isMediaRecorderSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export function isSpeechToTextSupported(): boolean {
  return Boolean(getBrowserSpeechRecognitionCtor());
}

export async function queryMicrophonePermission(): Promise<MicPermissionState> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return "unavailable";
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({
        name: "microphone" as PermissionName,
      });
      if (status.state === "granted") return "granted";
      if (status.state === "denied") return "denied";
      return "unknown";
    }
  } catch {
    // Some browsers (e.g. Safari/Firefox) do not support permissions.query("microphone")
  }
  return "unknown";
}

export function mapMicErrorToVietnamese(error: unknown): {
  permissionState: MicPermissionState;
  message: string;
} {
  const errName =
    error && typeof error === "object" && "name" in error
      ? String((error as { name?: unknown }).name)
      : "";

  if (
    errName === "NotAllowedError" ||
    errName === "PermissionDeniedError" ||
    errName === "SecurityError"
  ) {
    return {
      permissionState: "denied",
      message:
        "Trình duyệt chưa cấp quyền sử dụng Microphone. Hãy bấm vào biểu tượng ổ khóa trên thanh địa chỉ → cho phép Microphone → tải lại trang, hoặc nhập câu trả lời bằng văn bản bên dưới.",
    };
  }

  if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
    return {
      permissionState: "unavailable",
      message:
        "Không tìm thấy thiết bị microphone trên máy của bạn. Hãy cắm tai nghe/micro hoặc nhập câu trả lời bằng văn bản bên dưới.",
    };
  }

  if (errName === "NotReadableError" || errName === "TrackStartError") {
    return {
      permissionState: "unavailable",
      message:
        "Microphone đang được một ứng dụng khác sử dụng (ví dụ Zoom, Meet). Hãy đóng ứng dụng kia hoặc nhập văn bản trực tiếp.",
    };
  }

  return {
    permissionState: "unknown",
    message:
      "Không thể khởi động ghi âm microphone trên trình duyệt này. Bạn vẫn có thể gõ hoặc chỉnh sửa transcript bên dưới để luyện cùng AI.",
  };
}

export interface StartVoiceSessionCallbacks {
  lang: string;
  onTranscriptUpdate: (finalText: string, interimText: string) => void;
  onError: (message: string, permissionState?: MicPermissionState) => void;
  onStopped: (result: VoiceRecordingResult) => void;
}

/**
 * Manages real microphone audio capture (MediaRecorder) + browser Speech-to-Text
 * cleanly in parallel, with graceful fallback if only one capability is available.
 */
export class VoiceRecorderSession {
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private recognition: SpeechRecognitionLike | null = null;
  private chunks: Blob[] = [];
  private finalTranscript = "";
  private interimTranscript = "";
  private startedAtMs = 0;
  private active = false;
  private callbacks: StartVoiceSessionCallbacks | null = null;

  async start(callbacks: StartVoiceSessionCallbacks): Promise<boolean> {
    this.stopImmediate();
    this.callbacks = callbacks;
    this.chunks = [];
    this.finalTranscript = "";
    this.interimTranscript = "";
    this.startedAtMs = Date.now();

    const sttCtor = getBrowserSpeechRecognitionCtor();
    const canRecord = isMediaRecorderSupported();

    if (!canRecord && !sttCtor) {
      callbacks.onError(
        "Trình duyệt hiện tại chưa hỗ trợ ghi âm và Speech-to-Text. Bạn hãy nhập câu tiếng Anh trực tiếp vào ô văn bản để AI phản hồi.",
        "unavailable"
      );
      return false;
    }

    // 1. Request microphone & start MediaRecorder for real audio playback
    if (canRecord) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.mediaStream = stream;

        const mimeType =
          typeof MediaRecorder.isTypeSupported === "function" &&
          MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "";

        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            this.chunks.push(ev.data);
          }
        };

        recorder.start(250);
        this.mediaRecorder = recorder;
      } catch (err) {
        const mapped = mapMicErrorToVietnamese(err);
        callbacks.onError(mapped.message, mapped.permissionState);
        this.cleanupTracks();
        return false;
      }
    }

    // 2. Start Speech-to-Text (Web Speech API) if supported
    if (sttCtor) {
      try {
        const rec = new sttCtor();
        rec.lang = callbacks.lang || "en-US";
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onresult = (event) => {
          let finalized = "";
          let interim = "";
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            const text = res?.[0]?.transcript ?? "";
            if (res.isFinal) {
              finalized += `${text} `;
            } else {
              interim += text;
            }
          }
          this.finalTranscript = finalized.trim();
          this.interimTranscript = interim.trim();
          callbacks.onTranscriptUpdate(
            this.finalTranscript,
            this.interimTranscript
          );
        };

        rec.onerror = (ev) => {
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            callbacks.onError(
              "Quyền sử dụng Microphone cho Speech-to-Text đã bị từ chối.",
              "denied"
            );
          } else if (ev.error !== "no-speech" && ev.error !== "aborted") {
            callbacks.onError(
              "Speech-to-Text tạm gián đoạn — bản ghi âm vẫn được lưu và bạn có thể chỉnh sửa văn bản trước khi gửi."
            );
          }
        };

        rec.start();
        this.recognition = rec;
      } catch {
        // MediaRecorder still runs; user can review/edit transcript manually
      }
    }

    this.active = true;
    return true;
  }

  async stop(): Promise<VoiceRecordingResult> {
    if (!this.active) {
      return {
        transcript: this.getCombinedTranscript(),
        audioUrl: null,
        durationSeconds: 0,
        sttSupported: isSpeechToTextSupported(),
        recorderSupported: isMediaRecorderSupported(),
      };
    }

    this.active = false;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - this.startedAtMs) / 1000)
    );

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
      this.recognition = null;
    }

    const audioUrl = await this.finalizeMediaRecorder();
    this.cleanupTracks();

    const result: VoiceRecordingResult = {
      transcript: this.getCombinedTranscript(),
      audioUrl,
      durationSeconds,
      sttSupported: isSpeechToTextSupported(),
      recorderSupported: isMediaRecorderSupported(),
    };

    this.callbacks?.onStopped(result);
    return result;
  }

  stopImmediate(): void {
    this.active = false;
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Ignore
      }
      this.recognition = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try {
        this.mediaRecorder.stop();
      } catch {
        // Ignore
      }
    }
    this.mediaRecorder = null;
    this.cleanupTracks();
  }

  private getCombinedTranscript(): string {
    return [this.finalTranscript, this.interimTranscript]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  private finalizeMediaRecorder(): Promise<string | null> {
    const recorder = this.mediaRecorder;
    this.mediaRecorder = null;
    if (!recorder || recorder.state === "inactive") {
      if (this.chunks.length > 0) {
        const blob = new Blob(this.chunks, { type: "audio/webm" });
        return Promise.resolve(URL.createObjectURL(blob));
      }
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      recorder.onstop = () => {
        if (this.chunks.length === 0) {
          resolve(null);
          return;
        }
        const blob = new Blob(this.chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        resolve(URL.createObjectURL(blob));
      };
      try {
        recorder.stop();
      } catch {
        resolve(null);
      }
    });
  }

  private cleanupTracks(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
  }
}
