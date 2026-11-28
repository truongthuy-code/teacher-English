import type { DocumentFileType, DocumentItem } from "@/types";

/**
 * Document parsing & storage service contract.
 * Keeps file parsing (PDF, DOCX, PPTX) cleanly separated from UI components.
 */
export interface ParsedDocumentPayload {
  fileName: string;
  fileType: DocumentFileType;
  pageCount: number;
  extractedText: string;
  detectedKeywords: string[];
}

export interface DocumentUploadInput {
  fileName: string;
  fileType: DocumentFileType;
  fileSizeBytes: number;
  subjectId: string;
  gradeLevel: string;
}

export interface DocumentService {
  listDocuments(): Promise<DocumentItem[]>;
  uploadDocument(input: DocumentUploadInput): Promise<DocumentItem>;
}
