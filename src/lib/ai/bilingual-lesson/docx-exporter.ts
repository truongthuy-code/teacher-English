import JSZip from "jszip";
import {
  BILINGUAL_ENGLISH_LEVELS,
  BILINGUAL_LAYOUT_MODES,
} from "@/lib/ai/bilingual-lesson/schemas";
import {
  computeTableColumnWidths,
  parseBilingualContentSegments,
  splitCellLines,
} from "@/lib/ai/bilingual-lesson/table-parser";
import type {
  BilingualBlockItem,
  BilingualLayoutMode,
  BilingualLessonPlanRecord,
} from "@/types";

const FONT_FAMILY = "Times New Roman";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function runXml(
  text: string,
  options?: {
    bold?: boolean;
    italic?: boolean;
    sizeHalfPt?: number;
    color?: string;
  }
): string {
  const rPr: string[] = [];
  if (options?.bold) rPr.push("<w:b/>");
  if (options?.italic) rPr.push("<w:i/>");
  const size = options?.sizeHalfPt ?? 22;
  rPr.push(`<w:sz w:val="${size}"/>`);
  rPr.push(`<w:szCs w:val="${size}"/>`);
  if (options?.color) rPr.push(`<w:color w:val="${options.color}"/>`);
  rPr.push(
    `<w:rFonts w:ascii="${FONT_FAMILY}" w:hAnsi="${FONT_FAMILY}" w:cs="${FONT_FAMILY}"/>`
  );
  return `<w:r><w:rPr>${rPr.join("")}</w:rPr><w:t xml:space="preserve">${escapeXml(
    text
  )}</w:t></w:r>`;
}

function paragraphXml(
  text: string,
  options?: {
    bold?: boolean;
    italic?: boolean;
    sizeHalfPt?: number;
    color?: string;
    spaceBefore?: number;
    spaceAfter?: number;
    leftIndent?: number;
    align?: "left" | "center" | "right";
    shadingFill?: string;
    leftBorderColor?: string;
  }
): string {
  const pPrParts: string[] = [
    `<w:spacing w:before="${options?.spaceBefore ?? 0}" w:after="${
      options?.spaceAfter ?? 70
    }" w:line="264" w:lineRule="auto"/>`,
  ];
  if (options?.align) {
    pPrParts.push(`<w:jc w:val="${options.align}"/>`);
  }
  if (options?.leftIndent) {
    pPrParts.push(`<w:ind w:left="${options.leftIndent}"/>`);
  }
  if (options?.shadingFill) {
    pPrParts.push(
      `<w:shd w:val="clear" w:color="auto" w:fill="${options.shadingFill}"/>`
    );
  }
  if (options?.leftBorderColor) {
    pPrParts.push(
      `<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${options.leftBorderColor}"/></w:pBdr>`
    );
  }

  return `<w:p><w:pPr>${pPrParts.join("")}</w:pPr>${runXml(text, options)}</w:p>`;
}

const LEAD_IN_REGEX =
  /^((?:[a-z]\)\s+[^.:]{2,36}[.:]|Bước\s+\d+\.[^.:]{2,48}[.:]|Step\s+\d+[.:][^.:]{0,48}[.:]|(?:Mục tiêu điều chỉnh|Nội dung điều chỉnh|Phương pháp|Học liệu|Sản phẩm điều chỉnh|Đánh giá điều chỉnh|Hỗ trợ của bạn học|Adjusted Objectives?|Adjustment Content|Adjusted Content|Method(?:ology)?|Learning Materials?|Adjusted (?:Expected )?Outcomes?|Adjusted Products?|Adjusted Assessment|Peer Support|Tự chủ và tự học|Giao tiếp và hợp tác|Giải quyết vấn đề và sáng tạo|Chăm chỉ|Trách nhiệm|Mã chỉ báo tích hợp|Integrated Indicator Code)[.:])(?:\s+|$))([\s\S]*)$/i;

const STANDALONE_SUBHEADING_REGEX =
  /^(?:[1-9]\.\s+[^.:]{2,60}|[a-z]\)\s+[^.:]{2,60}|PHỤ\s+LỤC\b.*|[A-F]\.\s+[A-ZÀ-Ỹ]{2,}.*|PHIẾU\s+(?:HỌC\s+TẬP|HÒA\s+NHẬP)\b.*|APPENDIX\b.*|WORKSHEET\s+\d+.*|INCLUSIVE\s+WORKSHEET\s+\d+.*|TIẾT\s+\d+.*|PERIOD\s+\d+.*)$/i;

const INCLUSIVE_HEADER_REGEX =
  /^(?:Hỗ trợ học sinh khuyết tật hòa nhập|Inclusive Education Support|Support for (?:inclusive education )?students(?: with disabilities)?)$/i;

/**
 * Formats a body line with authentic lesson-plan typography:
 * bold subheadings, green inclusive-support headers, and bold inline lead-in labels.
 */
function formattedBodyParagraphXml(
  text: string,
  options: {
    sizeHalfPt: number;
    color: string;
    leftIndent?: number;
    leftBorderColor?: string;
    shadingFill?: string;
  }
): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return paragraphXml(" ", { sizeHalfPt: 12, spaceAfter: 30 });
  }

  if (INCLUSIVE_HEADER_REGEX.test(trimmed)) {
    return paragraphXml(trimmed, {
      bold: true,
      sizeHalfPt: options.sizeHalfPt,
      color: "15803D",
      spaceBefore: 60,
      spaceAfter: 40,
      leftIndent: options.leftIndent,
      leftBorderColor: options.leftBorderColor,
      shadingFill: options.shadingFill,
    });
  }

  if (STANDALONE_SUBHEADING_REGEX.test(trimmed) && trimmed.length <= 110) {
    return paragraphXml(trimmed, {
      bold: true,
      sizeHalfPt: options.sizeHalfPt,
      color: options.color,
      spaceBefore: 70,
      spaceAfter: 45,
      leftIndent: options.leftIndent,
      leftBorderColor: options.leftBorderColor,
      shadingFill: options.shadingFill,
    });
  }

  const leadMatch = trimmed.match(LEAD_IN_REGEX);
  if (leadMatch && leadMatch[2]?.trim()) {
    const pPrParts: string[] = [
      `<w:spacing w:before="0" w:after="55" w:line="264" w:lineRule="auto"/>`,
    ];
    if (options.leftIndent) {
      pPrParts.push(`<w:ind w:left="${options.leftIndent}"/>`);
    }
    if (options.shadingFill) {
      pPrParts.push(
        `<w:shd w:val="clear" w:color="auto" w:fill="${options.shadingFill}"/>`
      );
    }
    if (options.leftBorderColor) {
      pPrParts.push(
        `<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${options.leftBorderColor}"/></w:pBdr>`
      );
    }

    const leadRun = runXml(leadMatch[1], {
      bold: true,
      sizeHalfPt: options.sizeHalfPt,
      color: options.color,
    });
    const restRun = runXml(leadMatch[2], {
      sizeHalfPt: options.sizeHalfPt,
      color: options.color,
    });
    return `<w:p><w:pPr>${pPrParts.join("")}</w:pPr>${leadRun}${restRun}</w:p>`;
  }

  return paragraphXml(trimmed, {
    sizeHalfPt: options.sizeHalfPt,
    color: options.color,
    spaceAfter: 55,
    leftIndent: options.leftIndent,
    leftBorderColor: options.leftBorderColor,
    shadingFill: options.shadingFill,
  });
}

function tableCellXml(
  innerXml: string,
  widthDxa: number,
  options?: {
    fill?: string;
    gridSpan?: number;
    padTopBottom?: number;
    padLeftRight?: number;
  }
): string {
  const ptb = options?.padTopBottom ?? 95;
  const plr = options?.padLeftRight ?? 120;
  const tcPr: string[] = [
    `<w:tcW w:w="${widthDxa}" w:type="dxa"/>`,
    `<w:tcMar><w:top w:w="${ptb}" w:type="dxa"/><w:left w:w="${plr}" w:type="dxa"/><w:bottom w:w="${ptb}" w:type="dxa"/><w:right w:w="${plr}" w:type="dxa"/></w:tcMar>`,
    `<w:vAlign w:val="top"/>`,
  ];
  if (options?.gridSpan && options.gridSpan > 1) {
    tcPr.push(`<w:gridSpan w:val="${options.gridSpan}"/>`);
  }
  if (options?.fill) {
    tcPr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${options.fill}"/>`);
  }

  // OOXML schema requirement: every `<w:tc>` MUST end with a `<w:p>` (never directly with `</w:tbl>`).
  const safeInner = innerXml.trimEnd().endsWith("</w:tbl>")
    ? `${innerXml}<w:p><w:pPr><w:spacing w:before="0" w:after="20"/></w:pPr></w:p>`
    : innerXml || `<w:p/>`;

  return `<w:tc><w:tcPr>${tcPr.join("")}</w:tcPr>${safeInner}</w:tc>`;
}

/**
 * Renders a real OOXML `<w:tbl>` table (used both for nested tables inside 2-column mode
 * and full-width tables inside interleaved portrait mode).
 */
function buildInnerTableXml(
  rows: string[][],
  tableWidthDxa: number,
  options: {
    headerFill: string;
    headerColor: string;
    borderColor: string;
    baseFontHalfPt: number;
  }
): string {
  if (rows.length === 0) return "";
  const colCount = rows[0].length;
  const colWidths = computeTableColumnWidths(rows, tableWidthDxa);
  // Slightly reduce font size for dense 4–5 column tables nested inside narrow half-page columns
  const cellFontHalfPt =
    tableWidthDxa < 7600 && colCount >= 4
      ? Math.max(17, options.baseFontHalfPt - 3)
      : tableWidthDxa < 7600 && colCount === 3
        ? Math.max(18, options.baseFontHalfPt - 2)
        : Math.max(19, options.baseFontHalfPt - 1);

  const padLR = tableWidthDxa < 7600 && colCount >= 4 ? 65 : 95;
  const padTB = tableWidthDxa < 7600 && colCount >= 4 ? 65 : 80;

  const xmlRows = rows.map((row, rowIdx) => {
    const isHeader = rowIdx === 0;
    const cellsXml = row
      .map((cellText, colIdx) => {
        const lines = splitCellLines(cellText);
        const cellParagraphs =
          lines.length > 0
            ? lines
                .map((line) =>
                  paragraphXml(line, {
                    bold: isHeader,
                    sizeHalfPt: cellFontHalfPt,
                    color: isHeader ? options.headerColor : "0F172A",
                    spaceAfter: 35,
                  })
                )
                .join("")
            : paragraphXml(" ", { sizeHalfPt: cellFontHalfPt, spaceAfter: 20 });

        return tableCellXml(cellParagraphs, colWidths[colIdx], {
          fill: isHeader ? options.headerFill : undefined,
          padTopBottom: padTB,
          padLeftRight: padLR,
        });
      })
      .join("");

    const trPr = isHeader
      ? "<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>"
      : "<w:trPr><w:cantSplit/></w:trPr>";
    return `<w:tr>${trPr}${cellsXml}</w:tr>`;
  });

  const gridCols = colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join("");

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${tableWidthDxa}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="${options.borderColor}"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="${options.borderColor}"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="${options.borderColor}"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="${options.borderColor}"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="${options.borderColor}"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="${options.borderColor}"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid>${gridCols}</w:tblGrid>
    ${xmlRows.join("\n")}
  </w:tbl>`;
}

/**
 * Converts a bilingual block's text into OOXML paragraphs AND real `<w:tbl>` tables.
 */
function buildRichContentXml(
  content: string,
  options: {
    sizeHalfPt: number;
    color: string;
    tableWidthDxa: number;
    tableHeaderFill: string;
    tableHeaderColor: string;
    tableBorderColor: string;
    leftIndent?: number;
    leftBorderColor?: string;
    shadingFill?: string;
  }
): string {
  const segments = parseBilingualContentSegments(content);
  if (segments.length === 0) {
    return paragraphXml(" ", { sizeHalfPt: options.sizeHalfPt, spaceAfter: 40 });
  }

  const xmlParts: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.type === "table") {
      xmlParts.push(
        buildInnerTableXml(seg.rows, options.tableWidthDxa, {
          headerFill: options.tableHeaderFill,
          headerColor: options.tableHeaderColor,
          borderColor: options.tableBorderColor,
          baseFontHalfPt: options.sizeHalfPt,
        })
      );
      // Small spacing paragraph after each table so consecutive tables don't visually stick together
      xmlParts.push(
        `<w:p><w:pPr><w:spacing w:before="0" w:after="70"/></w:pPr></w:p>`
      );
    } else {
      xmlParts.push(
        formattedBodyParagraphXml(seg.text, {
          sizeHalfPt: options.sizeHalfPt,
          color: options.color,
          leftIndent: options.leftIndent,
          leftBorderColor: options.leftBorderColor,
          shadingFill: options.shadingFill,
        })
      );
    }
  }

  return xmlParts.join("");
}

function buildTwoColumnTableXml(blocks: BilingualBlockItem[]): string {
  // A4 Landscape content width: 16838 - (2 * 850) = 15138 dxa -> 7569 each column
  const colWidth = 7569;
  const fullWidth = colWidth * 2;
  // Inner table width inside a 7569 dxa cell with 120 dxa left+right cell margins
  const innerTableWidth = colWidth - 280;
  const rows: string[] = [];

  // Header row (repeats across pages via w:tblHeader)
  rows.push(
    `<w:tr>
      <w:trPr><w:tblHeader/></w:trPr>
      ${tableCellXml(
        paragraphXml("TIẾNG VIỆT (Giáo án gốc)", {
          bold: true,
          sizeHalfPt: 22,
          color: "FFFFFF",
          spaceAfter: 0,
        }),
        colWidth,
        { fill: "1E3A8A" }
      )}
      ${tableCellXml(
        paragraphXml("ENGLISH (Bilingual Lesson Plan)", {
          bold: true,
          sizeHalfPt: 22,
          color: "FFFFFF",
          spaceAfter: 0,
        }),
        colWidth,
        { fill: "1D4ED8" }
      )}
    </w:tr>`
  );

  for (const block of blocks) {
    // Section banner row spanning both columns
    rows.push(
      `<w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        ${tableCellXml(
          paragraphXml(`${block.sectionTitleVi}  |  ${block.sectionTitleEn}`, {
            bold: true,
            sizeHalfPt: 22,
            color: "1E40AF",
            spaceAfter: 0,
          }),
          fullWidth,
          { fill: "EFF6FF", gridSpan: 2 }
        )}
      </w:tr>`
    );

    const viInner = buildRichContentXml(block.vietnamese, {
      sizeHalfPt: 21,
      color: "0F172A",
      tableWidthDxa: innerTableWidth,
      tableHeaderFill: "F1F5F9",
      tableHeaderColor: "0F172A",
      tableBorderColor: "64748B",
    });

    const enParts: string[] = [
      buildRichContentXml(block.english, {
        sizeHalfPt: 21,
        color: "0F172A",
        tableWidthDxa: innerTableWidth,
        tableHeaderFill: "DBEAFE",
        tableHeaderColor: "1E3A8A",
        tableBorderColor: "64748B",
      }),
    ];

    if (block.classroomCues.length > 0) {
      enParts.push(
        paragraphXml("Classroom Cues (Câu nói trên lớp):", {
          bold: true,
          italic: true,
          sizeHalfPt: 19,
          color: "1D4ED8",
          spaceBefore: 60,
          spaceAfter: 25,
        })
      );
      for (const cue of block.classroomCues) {
        enParts.push(
          paragraphXml(`• "${cue}"`, {
            italic: true,
            sizeHalfPt: 19,
            color: "334155",
            spaceAfter: 30,
          })
        );
      }
    }

    rows.push(
      `<w:tr>
        ${tableCellXml(viInner, colWidth)}
        ${tableCellXml(enParts.join(""), colWidth)}
      </w:tr>`
    );
  }

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${fullWidth}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideV w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid>
      <w:gridCol w:w="${colWidth}"/>
      <w:gridCol w:w="${colWidth}"/>
    </w:tblGrid>
    ${rows.join("\n")}
  </w:tbl>`;
}

function buildInterleavedXml(blocks: BilingualBlockItem[]): string {
  // Portrait A4 full content width: 11906 - (2 * 1134) = 9638 dxa
  const portraitTableWidth = 9638;
  const parts: string[] = [];

  for (const block of blocks) {
    parts.push(
      paragraphXml(`${block.sectionTitleVi}  —  ${block.sectionTitleEn}`, {
        bold: true,
        sizeHalfPt: 24,
        color: "1E40AF",
        spaceBefore: 180,
        spaceAfter: 80,
        shadingFill: "EFF6FF",
        leftBorderColor: "2563EB",
      })
    );

    parts.push(
      paragraphXml("Tiếng Việt (Bản gốc):", {
        bold: true,
        sizeHalfPt: 20,
        color: "475569",
        spaceAfter: 40,
      })
    );
    parts.push(
      buildRichContentXml(block.vietnamese, {
        sizeHalfPt: 22,
        color: "0F172A",
        tableWidthDxa: portraitTableWidth,
        tableHeaderFill: "F1F5F9",
        tableHeaderColor: "0F172A",
        tableBorderColor: "64748B",
      })
    );

    parts.push(
      paragraphXml("English (Bilingual Version):", {
        bold: true,
        sizeHalfPt: 20,
        color: "1D4ED8",
        spaceBefore: 70,
        spaceAfter: 40,
      })
    );
    parts.push(
      buildRichContentXml(block.english, {
        sizeHalfPt: 22,
        color: "0F172A",
        tableWidthDxa: portraitTableWidth,
        tableHeaderFill: "DBEAFE",
        tableHeaderColor: "1E3A8A",
        tableBorderColor: "64748B",
        leftIndent: 220,
        leftBorderColor: "93C5FD",
        shadingFill: "F8FAFC",
      })
    );

    if (block.classroomCues.length > 0) {
      parts.push(
        paragraphXml(
          `Classroom Cues: ${block.classroomCues
            .map((c) => `"${c}"`)
            .join("  •  ")}`,
          {
            italic: true,
            sizeHalfPt: 20,
            color: "1D4ED8",
            leftIndent: 220,
            spaceBefore: 50,
            spaceAfter: 90,
          }
        )
      );
    }
  }

  return parts.join("\n");
}

function buildGlossaryTableXml(
  glossary: BilingualLessonPlanRecord["glossary"],
  isLandscape: boolean
): string {
  if (glossary.length === 0) return "";
  const totalWidth = isLandscape ? 15138 : 9638;
  const col1 = Math.round(totalWidth * 0.24);
  const col2 = Math.round(totalWidth * 0.18);
  const col3 = Math.round(totalWidth * 0.23);
  const col4 = totalWidth - col1 - col2 - col3;

  const rows: string[] = [
    `<w:tr>
      <w:trPr><w:tblHeader/></w:trPr>
      ${tableCellXml(
        paragraphXml("Thuật ngữ Tiếng Anh", {
          bold: true,
          sizeHalfPt: 20,
          color: "FFFFFF",
          spaceAfter: 0,
        }),
        col1,
        { fill: "0F172A" }
      )}
      ${tableCellXml(
        paragraphXml("IPA & Loại từ", {
          bold: true,
          sizeHalfPt: 20,
          color: "FFFFFF",
          spaceAfter: 0,
        }),
        col2,
        { fill: "0F172A" }
      )}
      ${tableCellXml(
        paragraphXml("Nghĩa Tiếng Việt", {
          bold: true,
          sizeHalfPt: 20,
          color: "FFFFFF",
          spaceAfter: 0,
        }),
        col3,
        { fill: "0F172A" }
      )}
      ${tableCellXml(
        paragraphXml("Ví dụ sử dụng trên lớp", {
          bold: true,
          sizeHalfPt: 20,
          color: "FFFFFF",
          spaceAfter: 0,
        }),
        col4,
        { fill: "0F172A" }
      )}
    </w:tr>`,
  ];

  for (const item of glossary) {
    rows.push(
      `<w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        ${tableCellXml(
          paragraphXml(item.termEn, {
            bold: true,
            sizeHalfPt: 20,
            color: "1E40AF",
            spaceAfter: 0,
          }),
          col1
        )}
        ${tableCellXml(
          paragraphXml(
            [item.ipa, item.wordType ? `(${item.wordType})` : ""]
              .filter(Boolean)
              .join(" "),
            { sizeHalfPt: 19, color: "475569", spaceAfter: 0 }
          ),
          col2
        )}
        ${tableCellXml(
          paragraphXml(item.termVi, {
            sizeHalfPt: 20,
            color: "0F172A",
            spaceAfter: 0,
          }),
          col3
        )}
        ${tableCellXml(
          paragraphXml(item.usageExample || "—", {
            italic: true,
            sizeHalfPt: 19,
            color: "334155",
            spaceAfter: 0,
          }),
          col4
        )}
      </w:tr>`
    );
  }

  return [
    paragraphXml("BẢNG THUẬT NGỮ CHUYÊN MÔN — SUBJECT GLOSSARY", {
      bold: true,
      sizeHalfPt: 24,
      color: "1E3A8A",
      spaceBefore: 240,
      spaceAfter: 100,
    }),
    `<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${totalWidth}" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="${col1}"/>
        <w:gridCol w:w="${col2}"/>
        <w:gridCol w:w="${col3}"/>
        <w:gridCol w:w="${col4}"/>
      </w:tblGrid>
      ${rows.join("\n")}
    </w:tbl>`,
  ].join("\n");
}

/**
 * Generates a real OOXML Word (.docx) binary buffer for a bilingual lesson plan.
 * Supports BOTH layouts AND renders embedded lesson-plan tables (Rubrics, Worksheets,
 * Inclusive Worksheets, Answer Keys) as real OOXML `<w:tbl>` tables with borders & header shading:
 * - `two_column`: A4 Landscape side-by-side Vietnamese | English table (with nested `<w:tbl>`)
 * - `interleaved`: A4 Portrait alternating Vietnamese -> English blocks (with full-width `<w:tbl>`)
 */
export async function buildBilingualLessonPlanDocxBuffer(
  plan: BilingualLessonPlanRecord,
  overrideLayoutMode?: BilingualLayoutMode
): Promise<Buffer> {
  const layoutMode = overrideLayoutMode ?? plan.layoutMode;
  const isTwoColumn = layoutMode === "two_column";
  const levelMeta = BILINGUAL_ENGLISH_LEVELS[plan.englishLevel];
  const layoutMeta = BILINGUAL_LAYOUT_MODES[layoutMode];

  const bodyParts: string[] = [
    paragraphXml("GIÁO ÁN SONG NGỮ VIỆT – ANH  |  BILINGUAL LESSON PLAN", {
      bold: true,
      sizeHalfPt: 20,
      color: "2563EB",
      align: "center",
      spaceAfter: 60,
    }),
    paragraphXml(plan.titleVi, {
      bold: true,
      sizeHalfPt: 32,
      color: "0F172A",
      align: "center",
      spaceAfter: 40,
    }),
  ];

  if (plan.titleEn) {
    bodyParts.push(
      paragraphXml(plan.titleEn, {
        bold: true,
        italic: true,
        sizeHalfPt: 26,
        color: "1D4ED8",
        align: "center",
        spaceAfter: 120,
      })
    );
  }

  bodyParts.push(
    paragraphXml(
      `Môn học: ${plan.subjectName || "Chuyên môn"}  •  Cấp/Lớp: ${
        plan.gradeLevel || "THPT"
      }  •  Mức độ tiếng Anh: ${levelMeta.label}  •  Bố cục: ${
        layoutMeta.shortLabel
      }  •  Nguồn: ${plan.sourceFileName || "Giáo án tải lên"}`,
      {
        sizeHalfPt: 19,
        color: "475569",
        align: "center",
        spaceAfter: 180,
      }
    )
  );

  if (isTwoColumn) {
    bodyParts.push(buildTwoColumnTableXml(plan.blocks));
  } else {
    bodyParts.push(buildInterleavedXml(plan.blocks));
  }

  if (plan.includeGlossary && plan.glossary.length > 0) {
    bodyParts.push(buildGlossaryTableXml(plan.glossary, isTwoColumn));
  }

  const pageSectionXml = isTwoColumn
    ? `<w:sectPr>
        <w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>
        <w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850"/>
      </w:sectPr>`
    : `<w:sectPr>
        <w:pgSz w:w="11906" w:h="16838"/>
        <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/>
      </w:sectPr>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join("\n    ")}
    ${pageSectionXml}
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`;

  const zip = new JSZip();
  zip.file("[Content_Types].xml", contentTypesXml);
  zip.file("_rels/.rels", rootRelsXml);
  zip.file("word/document.xml", documentXml);
  zip.file("word/_rels/document.xml.rels", docRelsXml);

  return zip.generateAsync({ type: "nodebuffer" });
}
