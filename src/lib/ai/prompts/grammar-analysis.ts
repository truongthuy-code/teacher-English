export function buildGrammarAnalysisGuideline(): string {
  return [
    "Quy tắc phân tích ngữ pháp, mẫu câu và từ vựng (Grammar & Vocabulary rules):",
    "- `ipa`: cung cấp phiên âm IPA rõ ràng cho cả câu hoặc cụm chính.",
    "- `sentence_pattern`: rút ra công thức tái sử dụng ngắn gọn (ví dụ: 'Today we learn about + [topic]').",
    "- `grammar_explanation`: giải thích ngắn 1–2 câu bằng tiếng Việt dễ hiểu cho người mất gốc.",
    "- `vocabulary`: trích 2–4 từ/cụm từ quan trọng nhất với đầy đủ `word`, `ipa`, `vietnamese_meaning`, `word_type`, `example`.",
    "- `usage_context` và `teaching_context`: nêu rõ thời điểm dùng trên lớp (mở đầu, giải thích, thực hành, tổng kết).",
    "- `teacher_note`: mẹo phát âm hoặc lưu ý thực tế giúp giáo viên nói tự tin.",
  ].join("\n");
}

export function buildGrammarAnalysisPrompt(
  englishSentence: string,
  level: string
): { system: string; user: string } {
  return {
    system: `You are an English grammar coach for Vietnamese teachers. ${buildGrammarAnalysisGuideline()}`,
    user: `Phân tích mẫu câu, ngữ pháp và từ vựng cho câu cấp độ ${level}:\n"${englishSentence}"`,
  };
}
