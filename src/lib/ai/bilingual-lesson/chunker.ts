import type { BilingualBlockType, DocumentFileType } from "@/types";

export interface SourceLessonSection {
  sectionKey: string;
  sectionTitleVi: string;
  blockType: BilingualBlockType;
  vietnamese: string;
}

// High ceiling so full 10–15 page Circular 5512 lesson plans (including Rubrics, Worksheets & Answer Keys)
// are NEVER silently truncated.
const MAX_SECTIONS = 36;
const MAX_SECTION_CHARS = 2_800;

const SLIDE_MARKER_REGEX =
  /^(?:---\s*)?(?:slide|trang\s+chiếu)\s+(\d+)(?:\s*[:\-–—.]\s*(.*))?(?:\s*---)?$/i;

// Strict structural headings ONLY — deliberately excludes prose lines like "Mục tiêu điều chỉnh. ..."
const STRUCTURAL_HEADING_PATTERNS: RegExp[] = [
  /^#{1,3}\s+(.+)$/,
  /^(I{1,3}|IV|V|VI|VII|VIII|IX|X)\.\s+[A-ZÀ-Ỹ0-9]/,
  /^(?:Hoạt\s+động|HOẠT\s+ĐỘNG|HĐ)\s+\d+\s*[:.\-–—]?\s*/i,
  /^\d+\.\d+\.\s+[A-ZÀ-Ỹ]/,
  /^(?:PHỤ\s+LỤC|PHẦN|CHƯƠNG|BÀI|CHỦ\s+ĐỀ)\s*[0-9IVX.:-]/,
  /^[A-F]\.\s+[A-ZÀ-Ỹ]{2,}/,
  /^(?:PHIẾU\s+HỌC\s+TẬP|PHIẾU\s+HÒA\s+NHẬP|BẢNG\s+PHẢN\s+HỒI)\b/i,
  /^(?:TIẾT\s+\d+)\s*$/,
];

function detectBlockType(
  title: string,
  body: string,
  isSlide: boolean
): BilingualBlockType {
  if (isSlide) return "slide";
  if (/^\|.+\|/m.test(body)) return "table";
  if (
    /hoạt\s+động|hđ\s+\d|tiến\s+trình|nhiệm\s+vụ|khởi\s+động|hình\s+thành|luyện\s+tập|vận\s+dụng|\d+\.\d+\./i.test(
      title
    )
  ) {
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
  if (!trimmed || trimmed.length > 130) return false;
  if (trimmed.startsWith("|")) return false;
  // Never treat normal sentences ending in a period with body text after it (e.g. "Mục tiêu điều chỉnh. Chỉ vào dòng...") as headings
  if (
    /^(?:Mục\s+tiêu|Nội\s+dung|Phương\s+pháp|Học\s+liệu|Sản\s+phẩm|Đánh\s+giá|Hỗ\s+trợ|Bước\s+\d)/i.test(
      trimmed
    )
  ) {
    return false;
  }
  return STRUCTURAL_HEADING_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Splits a long section cleanly on paragraph boundaries WITHOUT ever cutting a Markdown table in half.
 */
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

  // Group contiguous table rows together as atomic units so tables stay intact
  const rawLines = text.split("\n");
  const units: string[] = [];
  let buf: string[] = [];
  let inTable = false;

  const flushBuf = () => {
    const joined = buf.join("\n").trim();
    if (joined) units.push(joined);
    buf = [];
  };

  for (const line of rawLines) {
    const trimmed = line.trim();
    const isTableRow = trimmed.startsWith("|") && trimmed.includes("|");

    if (!trimmed) {
      flushBuf();
      inTable = false;
      continue;
    }

    if (isTableRow) {
      if (!inTable && buf.length > 0) flushBuf();
      inTable = true;
      buf.push(line);
    } else {
      if (inTable && buf.length > 0) flushBuf();
      inTable = false;
      buf.push(line);
    }
  }
  flushBuf();

  const parts: string[] = [];
  let current = "";

  for (const unit of units) {
    if (current && current.length + unit.length + 2 > MAX_SECTION_CHARS) {
      parts.push(current.trim());
      current = unit;
    } else {
      current = current ? `${current}\n\n${unit}` : unit;
    }
  }
  if (current.trim()) parts.push(current.trim());

  return parts.map((chunk, idx) => {
    const title =
      parts.length > 1 ? `${baseTitle} (Phần ${idx + 1})` : baseTitle;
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
 * into cleanly structured sections while preserving 100% of headings, tables, worksheets, and appendices.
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
        sectionKey: "sec_1",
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
  let pendingLeadHeadings: string[] = [];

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
      const cleaned = cleanHeadingTitle(trimmed);
      if (currentGroup) {
        const hasBody = Boolean(currentGroup.lines.join("\n").trim());
        if (hasBody) {
          rawGroups.push(currentGroup);
          currentGroup = {
            title: cleaned,
            isSlide: false,
            lines: [...pendingLeadHeadings],
          };
          pendingLeadHeadings = [];
        } else {
          // Consecutive heading (e.g. "PHỤ LỤC..." followed immediately by "A. HỆ THỐNG..." then "PHIẾU HỌC TẬP SỐ 1"):
          // NEVER drop the parent heading — carry it cleanly into the section body!
          pendingLeadHeadings.push(currentGroup.title);
          currentGroup = {
            title: cleaned,
            isSlide: false,
            lines: [...pendingLeadHeadings],
          };
          pendingLeadHeadings = [];
        }
      } else {
        currentGroup = {
          title: cleaned,
          isSlide: false,
          lines: [],
        };
      }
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

  // Fallback for documents without recognized headings (common in some PDFs)
  let expanded: SourceLessonSection[] = [];
  if (rawGroups.length <= 1 && normalized.length > 1_600) {
    expanded = splitLongText(
      rawGroups[0]?.title || fallbackTitle || "Nội dung giáo án",
      rawGroups[0]?.lines.join("\n") || normalized,
      hasSlides
    );
  } else {
    for (const group of rawGroups) {
      const body = group.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
      if (!body) continue;
      expanded.push(...splitLongText(group.title, body, group.isSlide));
    }
  }

  // Only merge adjacent short sections if we exceed MAX_SECTIONS — NEVER truncate text!
  while (expanded.length > MAX_SECTIONS) {
    // Merge the two shortest adjacent sections
    let bestIdx = expanded.length - 2;
    let smallestLen = Infinity;
    for (let i = 0; i < expanded.length - 1; i++) {
      const combined =
        expanded[i].vietnamese.length + expanded[i + 1].vietnamese.length;
      if (combined < smallestLen) {
        smallestLen = combined;
        bestIdx = i;
      }
    }
    const a = expanded[bestIdx];
    const b = expanded[bestIdx + 1];
    const mergedText = `${a.vietnamese}\n\n${b.sectionTitleVi}\n${b.vietnamese}`;
    expanded.splice(bestIdx, 2, {
      sectionKey: "",
      sectionTitleVi: a.sectionTitleVi,
      blockType: detectBlockType(a.sectionTitleVi, mergedText, false),
      vietnamese: mergedText,
    });
  }

  return expanded.map((sec, index) => ({
    ...sec,
    sectionKey: `sec_${index + 1}`,
  }));
}
