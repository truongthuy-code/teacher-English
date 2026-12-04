"use client";

import { useEffect, useState } from "react";
import {
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Turtle,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  audioService,
  NORMAL_SPEECH_RATE,
  PLAYBACK_SPEED_OPTIONS,
  SLOW_SPEECH_RATE,
  type AudioPlaybackState,
} from "@/services/audio/audio-service";

interface AudioPlayerBarProps {
  text: string;
  lang?: string;
  defaultRate?: number;
  prominent?: boolean;
  onAudioStarted?: () => void;
}

export function AudioPlayerBar({
  text,
  lang = "en-US",
  defaultRate = NORMAL_SPEECH_RATE,
  prominent = false,
  onAudioStarted,
}: AudioPlayerBarProps) {
  const [playbackState, setPlaybackState] = useState<AudioPlaybackState>("idle");
  const [rate, setRate] = useState<number>(defaultRate || NORMAL_SPEECH_RATE);
  const [supported, setSupported] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setSupported(audioService.isSupported());
    const unsub = audioService.subscribe((next) => {
      setPlaybackState(next);
    });
    return () => {
      unsub();
    };
  }, []);

  // Stop audio cleanly whenever sentence text changes
  useEffect(() => {
    audioService.stop();
    setErrorMessage(null);
  }, [text]);

  const handlePlayPause = () => {
    setErrorMessage(null);
    if (playbackState === "playing") {
      const paused = audioService.pause();
      if (!paused) {
        audioService.stop();
      }
      return;
    }
    if (playbackState === "paused") {
      audioService.resume();
      return;
    }
    const ok = audioService.play(text, {
      lang,
      rate,
      onError: (msg) => setErrorMessage(msg),
    });
    if (ok) onAudioStarted?.();
  };

  const handleReplay = () => {
    setErrorMessage(null);
    const ok = audioService.replay(text, {
      lang,
      rate,
      onError: (msg) => setErrorMessage(msg),
    });
    if (ok) onAudioStarted?.();
  };

  const handlePlaySlow = () => {
    setErrorMessage(null);
    setRate(SLOW_SPEECH_RATE);
    const ok = audioService.playSlow(text, {
      lang,
      onError: (msg) => setErrorMessage(msg),
    });
    if (ok) onAudioStarted?.();
  };

  const handlePlayNormal = () => {
    setErrorMessage(null);
    setRate(NORMAL_SPEECH_RATE);
    const ok = audioService.playNormal(text, {
      lang,
      onError: (msg) => setErrorMessage(msg),
    });
    if (ok) onAudioStarted?.();
  };

  const handleRateChange = (nextRate: number) => {
    setRate(nextRate);
    audioService.setRate(nextRate);
    if (playbackState === "playing") {
      audioService.play(text, {
        lang,
        rate: nextRate,
        onError: (msg) => setErrorMessage(msg),
      });
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border p-3.5 sm:p-4",
        prominent
          ? "border-blue-200 bg-blue-50/70"
          : "border-slate-200/80 bg-white"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-full",
              playbackState === "playing"
                ? "bg-blue-600 text-white"
                : "bg-blue-100 text-blue-700"
            )}
          >
            {supported ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-800">
              Khu vực nghe phát âm
            </p>
            <p className="text-[11px] text-slate-500">
              {playbackState === "playing"
                ? `Đang đọc ở tốc độ ${rate}x...`
                : playbackState === "paused"
                  ? "Đã tạm dừng — bấm Tiếp tục để nghe tiếp"
                  : `Giọng ${lang} • Tốc độ ${rate}x`}
            </p>
          </div>
        </div>

        {/* Speed selector */}
        {supported ? (
          <div className="flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            <label htmlFor="audio-speed-select" className="sr-only">
              Điều chỉnh tốc độ đọc
            </label>
            <select
              id="audio-speed-select"
              value={String(rate)}
              onChange={(e) => handleRateChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {PLAYBACK_SPEED_OPTIONS.map((opt) => (
                <option key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* Large, mobile-friendly audio controls */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Button
          type="button"
          size="lg"
          disabled={!supported}
          onClick={handlePlayPause}
          className="col-span-2 h-11 text-sm font-semibold sm:col-span-1 sm:min-w-[155px]"
        >
          {playbackState === "playing" ? (
            <>
              <Pause className="h-4 w-4" />
              Tạm dừng
            </>
          ) : playbackState === "paused" ? (
            <>
              <Play className="h-4 w-4" />
              Tiếp tục nghe
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Nghe phát âm
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={!supported}
          onClick={handleReplay}
          className="h-11 bg-white text-sm"
        >
          <RotateCcw className="h-4 w-4 text-blue-600" />
          Nghe lại
        </Button>

        <Button
          type="button"
          variant={rate <= SLOW_SPEECH_RATE ? "secondary" : "outline"}
          size="lg"
          disabled={!supported}
          onClick={handlePlaySlow}
          className="h-11 text-sm"
        >
          <Turtle className="h-4 w-4 text-blue-600" />
          Nghe chậm (0.7x)
        </Button>

        <Button
          type="button"
          variant={rate === NORMAL_SPEECH_RATE ? "secondary" : "outline"}
          size="lg"
          disabled={!supported}
          onClick={handlePlayNormal}
          className="col-span-2 h-11 text-sm sm:col-span-1"
        >
          <Volume2 className="h-4 w-4 text-blue-600" />
          Chuẩn (1.0x)
        </Button>
      </div>

      {!supported ? (
        <p className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Trình duyệt của bạn chưa hỗ trợ Web Speech API. Bạn vẫn có thể học với phiên âm IPA và các chế độ luyện tập khác.
        </p>
      ) : null}

      {errorMessage ? (
        <p className="mt-2.5 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
