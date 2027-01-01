import JSZip from "jszip";
import { extractText } from "unpdf";
import { analyzeExtractedContent } from "@/services/documents/classifier";
import { defaultOcrProvider } from "@/services/documents/ocr-provider";
import type { ExtractedDocumentResult } from "@/services/documents/types";
import {
  validateDocumentFile,
  verifyFileMagicBytes,
} from "@/services/documents/validation";
import type { DocumentFileType } from "@/types";

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

function stripXmlTags(xml: string): string {
  return decodeXmlEntities(xml.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts text from a single OOXML `<w:p>` element while preserving spaces
 * across adjacent `<w:t xml:space="preserve">` runs, `<w:tab/>`, and `<w:br/>`.
 */
function extractDocxParagraphText(pXml: string): string {
  const tokenRegex =
    /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>/g;
  const parts: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(pXml)) !== null) {
    if (match[1] !== undefined) {
      parts.push(decodeXmlEntities(match[1]));
    } else if (match[0].startsWith("<w:tab")) {
      parts.push(" ");
    } else if (match[0].startsWith("<w:br")) {
      parts.push("\n");
    }
  }
  return parts
    .join("")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function extractDocxCellText(cellXml: string): string {
  const paragraphs = cellXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) ?? [];
  const cellLines: string[] = [];
  for (const p of paragraphs) {
    const pText = extractDocxParagraphText(p);
    if (!pText) continue;
    for (const subLine of pText.split("\n")) {
      const cleaned = subLine.replace(/\|/g, "/").trim();
      if (cleaned) cellLines.push(cleaned);
    }
  }
  return cellLines.join(" <br> ");
}

async function extractTxt(buffer: Buffer): Promise<{ text: string; pages: number }> {
  const raw = buffer.toString("utf-8").replace(/^\uFEFF/, "");
  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const pages = Math.max(1, Math.ceil(normalized.length / 2500));
  return { text: normalized, pages };
}

/**
 * Extracts paragraphs, headings, and multi-line tables from a DOCX archive (`word/document.xml`).
 */
async function extractDocx(
  buffer: Buffer
): Promise<{ text: string; pages: number }> {
  const zip = await JSZip.loadAsync(buffer);
  const documentXml = await zip.file("word/document.xml")?.async("string");
  if (!documentXml) {
    throw new Error("Không tìm thấy nội dung word/document.xml trong tệp DOCX.");
  }

  const lines: string[] = [];

  // Process top-level body blocks: tables (<w:tbl>) and paragraphs (<w:p>)
  const bodyMatch = documentXml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : documentXml;

  // Match top-level tables and paragraphs without duplicating paragraphs inside tables
  const tokens =
    bodyXml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g) ?? [];

  for (const token of tokens) {
    if (token.startsWith("<w:tbl")) {
      if (lines.length > 0 && lines[lines.length - 1] !== "") {
        lines.push("");
      }
      const rows = token.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) ?? [];
      for (const row of rows) {
        const cells = row.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) ?? [];
        const cellTexts = cells.map(extractDocxCellText);
        const nonEmpty = cellTexts.some(Boolean);
        if (nonEmpty) {
          lines.push(`| ${cellTexts.join(" | ")} |`);
        }
      }
      lines.push("");
      continue;
    }

    const paragraphText = extractDocxParagraphText(token);
    if (!paragraphText) continue;

    const styleMatch = token.match(/<w:pStyle\s+w:val="([^"]+)"/);
    const styleVal = styleMatch?.[1] ?? "";
    if (/^Heading1|^Title/i.test(styleVal)) {
      lines.push(`# ${paragraphText}`);
    } else if (/^Heading[2-6]/i.test(styleVal)) {
      lines.push(`## ${paragraphText}`);
    } else {
      lines.push(paragraphText);
    }
  }

  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const pages = Math.max(1, Math.ceil(text.length / 2200));
  return { text, pages };
}

/**
 * Extracts slide-by-slide text from a PPTX archive (`ppt/slides/slide*.xml`).
 */
async function extractPptx(
  buffer: Buffer
): Promise<{ text: string; pages: number }> {
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      return numA - numB;
    });

  if (slideNames.length === 0) {
    throw new Error("Không tìm thấy slide nào trong tệp PowerPoint (.pptx).");
  }

  const slideBlocks: string[] = [];

  for (let i = 0; i < slideNames.length; i++) {
    const xml = await zip.file(slideNames[i])?.async("string");
    if (!xml) continue;
    const paragraphs = xml.match(/<a:p[\s\S]*?<\/a:p>/g) ?? [];
    const slideLines = paragraphs
      .map((p) => {
        const texts = p.match(/<a:t[^>]*>[\s\S]*?<\/a:t>/g) ?? [];
        return texts.map(stripXmlTags).join("").trim();
      })
      .filter(Boolean);

    slideBlocks.push(
      `--- Slide ${i + 1} ---\n${
        slideLines.length > 0 ? slideLines.join("\n") : "(Slide không có văn bản)"
      }`
    );
  }

  return {
    text: slideBlocks.join("\n\n").trim(),
    pages: slideNames.length,
  };
}

/**
 * Extracts text from a PDF buffer using `unpdf`.
 */
async function extractPdf(
  buffer: Buffer
): Promise<{ text: string; pages: number; warning?: string }> {
  const uint8 = new Uint8Array(buffer);
  const { text, totalPages } = await extractText(uint8, { mergePages: false });
  const pagesArray = Array.isArray(text) ? text : [String(text ?? "")];
  const merged = pagesArray
    .map((pageText, idx) =>
      pagesArray.length > 1
        ? `--- Trang ${idx + 1} ---\n${pageText.trim()}`
        : pageText.trim()
    )
    .filter((block) => block.trim().length > 0)
    .join("\n\n")
    .trim();

  if (!merged) {
    return {
      text: "[Tệp PDF không chứa lớp văn bản có thể sao chép — có thể là PDF dạng ảnh scan. Cần OCR ở giai đoạn xử lý ảnh.]",
      pages: totalPages || 1,
      warning:
        "PDF này không có văn bản chọn được (có thể là bản scan ảnh). Bạn vẫn có thể xem trước trực tiếp tệp PDF.",
    };
  }

  return {
    text: merged,
    pages: totalPages || pagesArray.length || 1,
  };
}

export class DocumentProcessingService {
  async processDocument(input: {
    buffer: Buffer;
    fileName: string;
    mimeType?: string;
  }): Promise<ExtractedDocumentResult> {
    const validation = validateDocumentFile({
      name: input.fileName,
      size: input.buffer.length,
      type: input.mimeType,
    });

    if (!validation.valid || !validation.fileType) {
      throw new Error(validation.error ?? "Tệp không hợp lệ.");
    }

    const fileType: DocumentFileType = validation.fileType;
    const magicCheck = verifyFileMagicBytes(input.buffer, fileType);
    if (!magicCheck.ok) {
      throw new Error(magicCheck.error ?? "Định dạng tệp không hợp lệ.");
    }

    let extractedText = "";
    let pageCount = 1;
    let ocrStatus: ExtractedDocumentResult["ocrStatus"] = "not-applicable";
    let warningMessage: string | undefined;

    if (fileType === "TXT") {
      const res = await extractTxt(input.buffer);
      extractedText = res.text;
      pageCount = res.pages;
    } else if (fileType === "DOCX") {
      const res = await extractDocx(input.buffer);
      extractedText = res.text;
      pageCount = res.pages;
    } else if (fileType === "PPTX") {
      const res = await extractPptx(input.buffer);
      extractedText = res.text;
      pageCount = res.pages;
    } else if (fileType === "PDF") {
      const res = await extractPdf(input.buffer);
      extractedText = res.text;
      pageCount = res.pages;
      warningMessage = res.warning;
    } else {
      const res = await defaultOcrProvider.extractFromImage(
        input.buffer,
        input.fileName,
        fileType
      );
      extractedText = res.text;
      pageCount = 1;
      ocrStatus = res.ocrStatus;
      warningMessage = res.warningMessage;
    }

    const analysis = analyzeExtractedContent(input.fileName, extractedText);
    const wordCount = extractedText
      .split(/\s+/)
      .filter((token) => token.length > 0).length;

    return {
      fileType,
      extractedText,
      summary: analysis.summary,
      pageCount,
      wordCount,
      detectedKeywords: analysis.detectedKeywords,
      processingStatus: "completed",
      ocrStatus,
      warningMessage,
      aiSuggestion: analysis.aiSuggestion,
    };
  }
}

export const documentProcessingService = new DocumentProcessingService();
