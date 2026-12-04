export interface DocumentAnalysisPromptInput {
  subjectName: string;
  lessonTitle?: string;
  sourceText: string;
  englishLevel: string;
  learningGoal: string;
}

export function buildDocumentAnalysisPrompt(
  input: DocumentAnalysisPromptInput
): { system: string; user: string } {
  return {
    system:
      "You are an expert Vietnamese-English curriculum analyst and subject-matter pedagogy specialist for Teacher English AI. Always return valid JSON matching the requested schema. Stay strictly grounded in the teacher's provided lesson content and avoid inventing unrelated facts or inaccurate subject terminology.",
    user: [
      `Phân tích tài liệu môn học sau để chuẩn bị tạo bài học tiếng Anh cho giáo viên Việt Nam.`,
      `- Môn học: ${input.subjectName}`,
      input.lessonTitle ? `- Tên bài dự kiến: ${input.lessonTitle}` : "",
      `- Trình độ tiếng Anh giáo viên: ${input.englishLevel}`,
      `- Mục tiêu học ưu tiên: ${input.learningGoal}`,
      "",
      "Yêu cầu phân tích:",
      "1. Xác định tên bài học tiếng Việt và tên tiếng Anh chính xác về mặt chuyên môn.",
      "2. Tóm tắt 3-6 kiến thức trọng tâm trực tiếp từ tài liệu.",
      "3. Liệt kê 5-12 thuật ngữ chuyên môn cốt lõi (kèm nghĩa tiếng Việt chính xác).",
      "4. Xác định 3-5 tình huống giao tiếp thực tế của giáo viên trong tiết dạy này.",
      "",
      "Nội dung tài liệu nguồn:",
      "\"\"\"",
      input.sourceText.slice(0, 12000),
      "\"\"\"",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
