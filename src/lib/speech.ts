"use client";

import { audioService } from "@/services/audio/audio-service";

export interface SpeakOptions {
  rate?: number;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function isSpeechSynthesisSupported(): boolean {
  return audioService.isSupported();
}

export function stopSpeaking(): void {
  audioService.stop();
}

export function speakEnglishText(
  text: string,
  options: SpeakOptions = {}
): boolean {
  return audioService.play(text, {
    lang: options.lang ?? "en-US",
    rate: options.rate ?? 0.92,
    onStateChange: (state) => {
      if (state === "playing") {
        options.onStart?.();
      }
    },
    onEnd: options.onEnd,
    onError: () => options.onError?.(),
  });
}
