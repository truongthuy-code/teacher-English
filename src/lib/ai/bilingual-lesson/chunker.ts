import type { BilingualBlockType, DocumentFileType } from "@/types";

export interface SourceLessonSection {
  sectionKey: string;
  sectionTitleVi: string;
  blockType: BilingualBlockType;
  vietnamese: string;
}

const MAX_SECTIONS = 14;
const MAX_SECTION_CHARS = 2_400;

const SLIDE_MARKER_REGEX = /^(?:---\s*)?(?:slide|trang\s+chiếu)\s+(\d+)(?:\s*[:\-–—.]\s*(.*))?(?:\s*---)?$/i;

// Matches Vietnamese 5512 lesson plan headings, markdown headings, Roman numerals, or Activity markers
const HEADING_PATTERNS: RegExp[] = [
  /^#{1,3}\s+(.+)$/,
  /^(I{1,3}|IV|V|VI|VII|VIII|IX|X)\.\s+(.+)$/,
  /^(?:Hoạt\s+động|HĐ)\s+\d+\s*[:.\-–—]?\s*(.*)$/i,
  /^(?:PHẦN|CHƯƠNG|BÀI|CHỦ\s+ĐỀ|TIẾT)\s+[0-9IVX]+\s*[:.\-–—]?\s*(.*)$/i,
  /^(?:Mục\s+tiêu|Thiết\s+bị\s+dạy\s+học|Tiến\s+trình\s+dạy\s+học|Củng\s+cố|Dặn\s+dò|Hướng\s+dẫn\s+về\s+nhà|Phiếu\s+học\s+tập)\b/i,
];

function detectBlockType(title: string, body: string, isSlide: boolean): BilingualBlockType {
  if (isSlide) return "slide";
  if (/^\|.+\|/m.test(body)) return "table";
  if (/hoạt\s+động|hđ\s+\d|tiến\s+trình|nhiệm\s+vụ|khởi\s+động|hình\s+thành|luyện\s+tập|vận\s+dụng/i.test(title)) {
    return "activity";
  }
  const bulletLines = body
    .split("\n")
    .filter((l) => /^(\s*[-•*+]\s+|\s*[a-z]\)\s+|\s*\d+\.\s+)/i.test(l));
  if (bulletLines.length >= 2) return "bullet_list";
  return "paragraph";
}

function cleanHeadingTitle(line: string): string {
  return line
    .replace(/^#{1,4}\s+/, "")
    .replace(/^---\s*/, "")
    .replace(/\s*---$/, "")
    .trim();
}

function isHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 140) return false;
  if (trimmed.startsWith("|")) return false;
  return HEADING_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function splitLongText(
  baseTitle: string,
  text: string,
  isSlide: boolean
): SourceLessonSection[] {
  if (text.length <= MAX_SECTION_CHARS) {
    return [
      {
        sectionKey: "",
        sectionTitleVi: baseTitle,
        blockType: detectBlockType(baseTitle, text, isSlide),
        vietnamese: text.trim(),
      },
    ];
  }

  const paragraphs = text.split(/\n{2,}/);
  const parts: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if (current && current.length + para.length + 2 > MAX_SECTION_CHARS) {
      parts.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }
  if (current.trim()) parts.push(current.trim());

  return parts.map((chunk, idx) => {
    const title = parts.length > 1 ? `${baseTitle} (Phần ${idx + 1})` : baseTitle;
    return {
      sectionKey: "",
      sectionTitleVi: title,
      blockType: detectBlockType(title, chunk, isSlide),
      vietnamese: chunk,
    };
  });
}

/**
 * Splits extracted lesson plan content (DOCX 5512, PPTX slides, PDF, TXT)
 * into cleanly structured, bounded sections ready for parallel bilingual conversion.
 */
export function chunkLessonPlanSource(
  rawText: string,
  fileType: DocumentFileType | "TEXT",
  fallbackTitle: string
): SourceLessonSection[] {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) {
    return [
      {
        sectionKey: "section_1",
        sectionTitleVi: fallbackTitle || "Nội dung bài học",
        blockType: "paragraph",
        vietnamese: fallbackTitle || "Nội dung bài học",
      },
    ];
  }

  const lines = normalized.split("\n");
  const hasSlides =
    fileType === "PPTX" ||
    lines.some((line) => SLIDE_MARKER_REGEX.test(line.trim()));

  const rawGroups: { title: string; isSlide: boolean; lines: string[] }[] = [];
  let currentGroup: { title: string; isSlide: boolean; lines: string[] } | null =
    null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (currentGroup) currentGroup.lines.push("");
      continue;
    }

    const slideMatch = trimmed.match(SLIDE_MARKER_REGEX);
    if (slideMatch) {
      if (currentGroup && currentGroup.lines.join("\n").trim()) {
        rawGroups.push(currentGroup);
      }
      const slideNum = slideMatch[1];
      const slideExtra = slideMatch[2]?.trim();
      currentGroup = {
        title: slideExtra ? `Slide ${slideNum}: ${slideExtra}` : `Slide ${slideNum}`,
        isSlide: true,
        lines: [],
      };
      continue;
    }

    if (!hasSlides && isHeadingLine(trimmed)) {
      if (currentGroup && currentGroup.lines.join("\n").trim()) {
        rawGroups.push(currentGroup);
      }
      currentGroup = {
        title: cleanHeadingTitle(trimmed),
        isSlide: false,
        lines: [],
      };
      continue;
    }

    if (!currentGroup) {
      currentGroup = {
        title: hasSlides ? "Slide 1: Mở đầu bài học" : "Thông tin chung & Mở đầu",
        isSlide: hasSlides,
        lines: [],
      };
    }

    currentGroup.lines.push(rawLine);
  }

  if (currentGroup && currentGroup.lines.join("\n").trim()) {
    rawGroups.push(currentGroup);
  }

  // Fallback: if document had no recognized headings at all (common in some PDFs),
  // split cleanly by paragraph groups (~1200 chars each) so the teacher still gets clear blocks.
  let expanded: SourceLessonSection[] = [];
  if (rawGroups.length <= 1 && normalized.length > 1_400) {
    const paragraphs = normalized.split(/\n{2,}/).filter((p) => p.trim());
    let chunk = "";
    let idx = 1;
    for (const para of paragraphs) {
      if (chunk && chunk.length + para.length > 1_350) {
        expanded.push({
          sectionKey: "",
          sectionTitleVi: `Phần ${idx}: ${extractSnippetTitle(chunk, fallbackTitle)}`,
          blockType: detectBlockType("", chunk, false),
          vietnamese: chunk.trim(),
        });
        idx += 1;
        chunk = para;
      } else {
        chunk = chunk ? `${chunk}\n\n${para}` : para;
      }
    }
    if (chunk.trim()) {
      expanded.push({
        sectionKey: "",
        sectionTitleVi: `Phần ${idx}: ${extractSnippetTitle(chunk, fallbackTitle)}`,
        blockType: detectBlockType("", chunk, false),
        vietnamese: chunk.trim(),
      });
    }
  } else {
    for (const group of rawGroups) {
      const body = group.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
      if (!body) continue;
      expanded.push(...splitLongText(group.title, body, group.isSlide));
    }
  }

  // Merge excess tail sections if a very long document exceeds MAX_SECTIONS
  if (expanded.length > MAX_SECTIONS) {
    const head = expanded.slice(0, MAX_SECTIONS - 1);
    const tail = expanded.slice(MAX_SECTIONS - 1);
    head.push({
      sectionKey: "",
      sectionTitleVi: `${tail[0].sectionTitleVi} & các phần còn lại`,
      blockType: tail[0].blockType,
      vietnamese: tail
        .map((s) => `${s.sectionTitleVi}\n${s.vietnamese}`)
        .join("\n\n")
        .slice(0, MAX_SECTION_CHARS * 2),
    });
    expanded = head;
  }

  return expanded.map((sec, index) => ({
    ...sec,
    sectionKey: `sec_${index + 1}`,
  }));
}

function extractSnippetTitle(text: string, fallback: string): string {
  const firstLine = text
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 4 && !l.startsWith("|"));
  if (!firstLine) return fallback;
  return firstLine.length > 65 ? `${firstLine.slice(0, 62)}...` : firstLine;
}
