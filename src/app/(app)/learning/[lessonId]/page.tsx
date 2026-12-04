import type { Metadata } from "next";
import { LearningRoomView } from "@/components/learning/room/learning-room-view";
import { LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type { LearningLevel, LearningMode } from "@/types";

export const metadata: Metadata = {
  title: "Phòng học tiếng Anh | Learning Room",
};

const VALID_MODES: LearningMode[] = [
  "study",
  "listening",
  "speaking",
  "vi-to-en",
  "review",
];

interface LearningRoomPageProps {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{
    level?: string;
    mode?: string;
    sentence?: string;
    filter?: string;
  }>;
}

export default async function LearningRoomPage({
  params,
  searchParams,
}: LearningRoomPageProps) {
  const { lessonId } = await params;
  const resolved = await searchParams;

  const initialLevel = LEARNING_LEVEL_ORDER.includes(
    resolved.level as LearningLevel
  )
    ? (resolved.level as LearningLevel)
    : undefined;

  let initialMode: LearningMode = "study";
  if (VALID_MODES.includes(resolved.mode as LearningMode)) {
    initialMode = resolved.mode as LearningMode;
  } else if (resolved.filter === "unlearned") {
    initialMode = "review";
  }

  return (
    <LearningRoomView
      lessonId={decodeURIComponent(lessonId)}
      initialLevel={initialLevel}
      initialMode={initialMode}
      initialSentenceId={resolved.sentence}
    />
  );
}
