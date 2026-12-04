import type { Metadata } from "next";
import {
  FlashcardsView,
  type DailyReviewFocus,
} from "@/components/flashcards/flashcards-view";
import type { FlashcardMode } from "@/types";

export const metadata: Metadata = {
  title: "Flashcards & Ôn tập SM-2",
};

const VALID_MODES: FlashcardMode[] = [
  "en-to-vi",
  "vi-to-en",
  "vocabulary",
  "sentence",
  "listening",
];

const VALID_FOCUS: DailyReviewFocus[] = [
  "all",
  "due-sentences",
  "due-vocab",
  "hard",
  "recent-wrong",
];

interface FlashcardsPageProps {
  searchParams: Promise<{
    lesson?: string;
    mode?: string;
    session?: string;
    focus?: string;
  }>;
}

export default async function FlashcardsPage({
  searchParams,
}: FlashcardsPageProps) {
  const resolved = await searchParams;

  const initialMode = VALID_MODES.includes(resolved.mode as FlashcardMode)
    ? (resolved.mode as FlashcardMode)
    : "en-to-vi";

  const initialFocus = VALID_FOCUS.includes(resolved.focus as DailyReviewFocus)
    ? (resolved.focus as DailyReviewFocus)
    : "all";

  const initialDailySession =
    resolved.session === "daily-5m" || Boolean(resolved.focus);

  return (
    <FlashcardsView
      initialLessonId={resolved.lesson}
      initialMode={initialMode}
      initialDailySession={initialDailySession}
      initialFocus={initialFocus}
    />
  );
}
