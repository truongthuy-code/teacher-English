import type {
  DocumentAiClassificationSuggestion,
  DocumentFileType,
  DocumentProcessingStatus,
} from "@/types";

export const MAX_DOCUMENT_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_DOCUMENT_SIZE_LABEL = "15 MB";

export const SUPPORTED_DOCUMENT_TYPES: DocumentFileType[] = [
  "PDF",
  "DOCX",
  "PPTX",
  "TXT",
  "JPG",
  "PNG",
  "WEBP",
];

export const ACCEPTED_FILE_EXTENSIONS =
  ".pdf,.docx,.pptx,.txt,.jpg,.jpeg,.png,.webp";

export interface DocumentValidationResult {
  valid: boolean;
  fileType?: DocumentFileType;
  error?: string;
}

export interface ExtractedDocumentResult {
  fileType: DocumentFileType;
  extractedText: string;
  summary: string;
  pageCount: number;
  wordCount: number;
  detectedKeywords: string[];
  processingStatus: DocumentProcessingStatus;
  ocrStatus?: "not-applicable" | "pending-vision-api" | "completed";
  warningMessage?: string;
  aiSuggestion: DocumentAiClassificationSuggestion;
}

export interface DocumentUploadMetadata {
  subjectId: string;
  subjectName: string;
  courseId?: string;
  courseTitle?: string;
  topicId?: string;
  topicTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  gradeLevel?: string;
  autoClassify?: boolean;
}
