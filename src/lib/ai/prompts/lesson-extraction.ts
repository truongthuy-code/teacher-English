export interface LessonExtractionPromptInput {
  subjectName: string;
  lessonTitle: string;
  coreConcepts: string[];
  keyTerms: string[];
  classroomSituations: string[];
}

export function buildLessonExtractionPrompt(
  input: LessonExtractionPromptInput
): string {
  return [
    `Ngữ cảnh bài học đã trích xuất cho môn ${input.subjectName}:`,
    `- Bài học: ${input.lessonTitle}`,
    `- Kiến thức trọng tâm: ${input.coreConcepts.join("; ")}`,
    `- Thuật ngữ cốt lõi: ${input.keyTerms.join(", ")}`,
    `- Tình huống đứng lớp: ${input.classroomSituations.join("; ")}`,
    "Mọi câu tiếng Anh tạo ra phải bám sát trực tiếp các kiến thức, thuật ngữ và tình huống trên.",
  ].join("\n");
}
