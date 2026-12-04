"use client";

import { BrowserTtsProvider } from "@/services/audio/browser-tts-provider";
import type {
  AudioPlaybackState,
  AudioSpeakOptions,
  TtsAudioProvider,
} from "@/services/audio/types";

export const SLOW_SPEECH_RATE = 0.7;
export const NORMAL_SPEECH_RATE = 1.0;

export const PLAYBACK_SPEED_OPTIONS = [
  { value: 0.6, label: "0.6x (Rất chậm)" },
  { value: 0.7, label: "0.7x (Chậm)" },
  { value: 0.85, label: "0.85x" },
  { value: 1.0, label: "1.0x (Chuẩn)" },
  { value: 1.15, label: "1.15x (Nhanh)" },
] as const;

type StateListener = (state: AudioPlaybackState) => void;

class AudioService {
  private provider: TtsAudioProvider;
  private listeners = new Set<StateListener>();
  private lastText = "";
  private lastLang = "en-US";
  private currentRate = NORMAL_SPEECH_RATE;

  constructor(provider: TtsAudioProvider) {
    this.provider = provider;
  }

  /**
   * Swap TTS provider at runtime (e.g., future cloud TTS / Gemini TTS)
   * without changing Learning Room UI components.
   */
  setProvider(nextProvider: TtsAudioProvider) {
    this.stop();
    this.provider = nextProvider;
  }

  getProviderName(): string {
    return this.provider.name;
  }

  isSupported(): boolean {
    return this.provider.isSupported();
  }

  supportsPause(): boolean {
    return this.provider.supportsPause();
  }

  supportsRateAdjustment(): boolean {
    return this.provider.supportsRateAdjustment();
  }

  getState(): AudioPlaybackState {
    return this.provider.getState();
  }

  getRate(): number {
    return this.currentRate;
  }

  setRate(rate: number) {
    this.currentRate = Math.min(1.5, Math.max(0.5, Number(rate.toFixed(2))));
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(state: AudioPlaybackState) {
    this.listeners.forEach((fn) => fn(state));
  }

  play(text: string, options: AudioSpeakOptions = {}): boolean {
    const rate = options.rate ?? this.currentRate;
    const lang = options.lang ?? this.lastLang;
    this.lastText = text;
    this.lastLang = lang;
    this.currentRate = rate;

    return this.provider.play(text, {
      ...options,
      lang,
      rate,
      onStateChange: (nextState) => {
        this.notify(nextState);
        options.onStateChange?.(nextState);
      },
    });
  }

  playNormal(text: string, options: Omit<AudioSpeakOptions, "rate"> = {}): boolean {
    return this.play(text, { ...options, rate: NORMAL_SPEECH_RATE });
  }

  playSlow(text: string, options: Omit<AudioSpeakOptions, "rate"> = {}): boolean {
    return this.play(text, { ...options, rate: SLOW_SPEECH_RATE });
  }

  pause(): boolean {
    const ok = this.provider.pause();
    if (ok) this.notify("paused");
    return ok;
  }

  resume(): boolean {
    const ok = this.provider.resume();
    if (ok) this.notify("playing");
    return ok;
  }

  togglePlayPause(text: string, options: AudioSpeakOptions = {}): boolean {
    const currentState = this.getState();
    if (currentState === "playing" && this.lastText === text) {
      return this.pause();
    }
    if (currentState === "paused" && this.lastText === text) {
      return this.resume();
    }
    return this.play(text, options);
  }

  replay(text?: string, options: AudioSpeakOptions = {}): boolean {
    const targetText = text ?? this.lastText;
    if (!targetText) return false;
    return this.play(targetText, {
      ...options,
      rate: options.rate ?? this.currentRate,
      lang: options.lang ?? this.lastLang,
    });
  }

  stop(): void {
    this.provider.stop();
    this.notify("idle");
  }
}

export const audioService = new AudioService(new BrowserTtsProvider());
export type { AudioPlaybackState, AudioSpeakOptions, TtsAudioProvider };
