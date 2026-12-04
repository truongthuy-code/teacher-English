"use client";

import type {
  AudioPlaybackState,
  AudioSpeakOptions,
  TtsAudioProvider,
} from "@/services/audio/types";

export class BrowserTtsProvider implements TtsAudioProvider {
  readonly id = "browser-tts" as const;
  readonly name = "Browser Web Speech API";

  private state: AudioPlaybackState = "idle";
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private activeOptions: AudioSpeakOptions | null = null;

  isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  supportsPause(): boolean {
    return (
      this.isSupported() &&
      typeof window.speechSynthesis.pause === "function" &&
      typeof window.speechSynthesis.resume === "function"
    );
  }

  supportsRateAdjustment(): boolean {
    return this.isSupported();
  }

  getState(): AudioPlaybackState {
    return this.state;
  }

  private setState(next: AudioPlaybackState) {
    this.state = next;
    this.activeOptions?.onStateChange?.(next);
  }

  private selectVoice(lang: string): SpeechSynthesisVoice | undefined {
    if (!this.isSupported()) return undefined;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return undefined;

    const normalized = lang.toLowerCase();
    return (
      voices.find(
        (v) =>
          v.lang.toLowerCase() === normalized &&
          (v.name.includes("Google") || v.name.includes("Natural"))
      ) ??
      voices.find((v) => v.lang.toLowerCase() === normalized) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en-us")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en"))
    );
  }

  play(text: string, options: AudioSpeakOptions = {}): boolean {
    if (!this.isSupported()) {
      options.onError?.(
        "Trình duyệt hiện tại không hỗ trợ Text-to-Speech (Web Speech API)."
      );
      return false;
    }

    const trimmed = text.trim();
    if (!trimmed) {
      return false;
    }

    try {
      this.stop();

      const utterance = new SpeechSynthesisUtterance(trimmed);
      const lang = options.lang ?? "en-US";
      utterance.lang = lang;
      utterance.rate = Math.min(2, Math.max(0.5, options.rate ?? 1));
      utterance.pitch = options.pitch ?? 1;
      utterance.volume = options.volume ?? 1;

      const voice = this.selectVoice(lang);
      if (voice) {
        utterance.voice = voice;
      }

      this.activeUtterance = utterance;
      this.activeOptions = options;

      utterance.onstart = () => {
        if (this.activeUtterance !== utterance) return;
        this.setState("playing");
      };

      utterance.onpause = () => {
        if (this.activeUtterance !== utterance) return;
        this.setState("paused");
      };

      utterance.onresume = () => {
        if (this.activeUtterance !== utterance) return;
        this.setState("playing");
      };

      utterance.onend = () => {
        if (this.activeUtterance !== utterance) return;
        this.activeUtterance = null;
        this.setState("idle");
        options.onEnd?.();
      };

      utterance.onerror = (event) => {
        if (this.activeUtterance !== utterance) return;
        this.activeUtterance = null;
        this.setState("idle");
        // Ignore intentional cancellations triggered by replay/stop
        if (event.error === "canceled" || event.error === "interrupted") {
          return;
        }
        options.onError?.(
          "Không thể phát âm thanh trên trình duyệt này. Vui lòng thử lại."
        );
      };

      window.speechSynthesis.speak(utterance);
      // Optimistically reflect playing state because some browsers delay onstart
      this.setState("playing");
      return true;
    } catch {
      this.activeUtterance = null;
      this.setState("idle");
      options.onError?.("Lỗi khởi tạo bộ phát Text-to-Speech.");
      return false;
    }
  }

  pause(): boolean {
    if (!this.isSupported() || this.state !== "playing") return false;
    try {
      window.speechSynthesis.pause();
      this.setState("paused");
      return true;
    } catch {
      return false;
    }
  }

  resume(): boolean {
    if (!this.isSupported() || this.state !== "paused") return false;
    try {
      window.speechSynthesis.resume();
      this.setState("playing");
      return true;
    } catch {
      return false;
    }
  }

  stop(): void {
    this.activeUtterance = null;
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    if (this.state !== "idle") {
      this.state = "idle";
      this.activeOptions?.onStateChange?.("idle");
    }
  }
}
