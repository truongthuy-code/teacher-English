export type AudioProviderId = "browser-tts" | "custom";

export type AudioPlaybackState = "idle" | "playing" | "paused";

export interface AudioSpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  onStateChange?: (state: AudioPlaybackState) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface TtsAudioProvider {
  readonly id: AudioProviderId;
  readonly name: string;
  isSupported(): boolean;
  supportsPause(): boolean;
  supportsRateAdjustment(): boolean;
  play(text: string, options?: AudioSpeakOptions): boolean;
  pause(): boolean;
  resume(): boolean;
  stop(): void;
  getState(): AudioPlaybackState;
}
