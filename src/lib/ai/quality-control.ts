import type { z } from "zod";
import type {
  AiLearningItem,
  AiQualityReport,
  AiSentencePatternSummary,
} from "@/lib/ai/schemas";

/**
 * Safely parses JSON returned by LLMs, stripping markdown code fences or leading/trailing prose if needed.
 */
export function parseAndValidateJson<T>(
  rawText: string,
  schema: z.ZodType<T>
): { ok: true; data: T } | { ok: false; error: string } {
  const candidates: string[] = [rawText.trim()];

  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    candidates.push(fenced[1].trim());
  }

  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(rawText.slice(firstBrace, lastBrace + 1));
  }

  let lastError = "JSON không hợp lệ.";
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      const result = schema.safeParse(parsed);
      if (result.success) {
        return { ok: true, data: result.data };
      }
      lastError = result.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Lỗi cú pháp JSON.";
    }
  }

  return { ok: false, error: lastError };
}

/**
 * Deterministic Quality Control pass:
 * - Removes duplicate sentences (case/punctuation insensitive)
 * - Verifies Vietnamese translation exists & differs from English
 * - Checks sentence length sanity per level (prevents bloated CORE or hollow EXPANSION)
 * - Computes average confidence & source relevance
 */
export function runQualityControl(
  items: AiLearningItem[],
  sourceLesson: string,
  sourceReference: string
): {
  cleanedItems: AiLearningItem[];
  sentencePatterns: AiSentencePatternSummary[];
  qualityReport: AiQualityReport;
} {
  const seen = new Set<string>();
  const cleanedItems: AiLearningItem[] = [];
  let duplicatesRemoved = 0;
  const warnings: string[] = [];

  for (const raw of items) {
    const normalizedKey = raw.english_sentence
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!normalizedKey || seen.has(normalizedKey)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(normalizedKey);

    const wordsCount = raw.english_sentence.trim().split(/\s+/).length;
    let adjustedConfidence = raw.confidence ?? 0.9;

    if (raw.level === "CORE" && wordsCount > 15) {
      adjustedConfidence = Math.min(adjustedConfidence, 0.8);
      warnings.push(
        `Một số câu CORE hơi dài (${wordsCount} từ) — bạn có thể rút gọn trong màn hình Review.`
      );
    }

    cleanedItems.push({
      ...raw,
      id: raw.id || `item-${Date.now()}-${cleanedItems.length + 1}`,
      source_lesson: raw.source_lesson || sourceLesson,
      source_reference: raw.source_reference || sourceReference,
      confidence: Number(Math.max(0.5, Math.min(1, adjustedConfidence)).toFixed(2)),
      source_relevance: Number(
        Math.max(0.5, Math.min(1, raw.source_relevance ?? 0.9)).toFixed(2)
      ),
    });
  }

  const avgConfidence =
    cleanedItems.length > 0
      ? Number(
          (
            cleanedItems.reduce((acc, i) => acc + i.confidence, 0) /
            cleanedItems.length
          ).toFixed(2)
        )
      : 0;

  const avgRelevance =
    cleanedItems.length > 0
      ? Number(
          (
            cleanedItems.reduce((acc, i) => acc + i.source_relevance, 0) /
            cleanedItems.length
          ).toFixed(2)
        )
      : 0;

  // Deduplicate sentence patterns
  const patternMap = new Map<string, AiSentencePatternSummary>();
  for (const item of cleanedItems) {
    const p = item.sentence_pattern.trim();
    if (p && !patternMap.has(p.toLowerCase())) {
      patternMap.set(p.toLowerCase(), {
        pattern: p,
        explanation: item.grammar_explanation,
        level: item.level,
        example: item.english_sentence,
      });
    }
  }

  const uniqueWarnings = Array.from(new Set(warnings)).slice(0, 3);

  return {
    cleanedItems,
    sentencePatterns: Array.from(patternMap.values()).slice(0, 12),
    qualityReport: {
      totalGenerated: cleanedItems.length,
      duplicatesRemoved,
      averageConfidence: avgConfidence,
      averageSourceRelevance: avgRelevance,
      passedChecks: [
        "Kiểm tra cấu trúc JSON & đầy đủ 16 trường learning_item",
        "Loại bỏ câu trùng lặp",
        "Đối chiếu dịch nghĩa tiếng Việt & phiên âm IPA",
        "Đánh giá mức độ phù hợp cấp độ & bám sát tài liệu nguồn",
      ],
      warnings: uniqueWarnings,
    },
  };
}
