export function buildTranslationGuideline(): string {
  return [
    "Quy tắc dịch tiếng Việt (Translation rules):",
    "- Dịch tự nhiên theo văn phong sư phạm Việt Nam, dễ hiểu, không dịch từng từ máy móc (word-by-word).",
    "- Giữ chính xác thuật ngữ sách giáo khoa phổ thông Việt Nam (ví dụ: 'vòng lặp', 'hệ điều hành', 'hợp lực', 'đỉnh parabol').",
    "- Phản ánh đúng sắc thái lịch sự khi giao tiếp với học sinh hoặc trang trọng khi thuyết trình.",
  ].join("\n");
}

export function buildTranslationPrompt(
  subjectName: string,
  englishSentence: string
): { system: string; user: string } {
  return {
    system: `You are a bilingual Vietnamese-English educational translator specializing in ${subjectName}. ${buildTranslationGuideline()}`,
    user: `Dịch câu sau sang tiếng Việt tự nhiên, chuẩn thuật ngữ môn ${subjectName}:\n"${englishSentence}"`,
  };
}
