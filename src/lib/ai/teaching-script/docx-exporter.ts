import JSZip from "jszip";
import {
  TEACHING_SCRIPT_LEVELS,
  TEACHING_SECTION_MAP,
} from "@/lib/ai/teaching-script/schemas";
import type { TeachingScriptRecord } from "@/types";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function paragraphXml(
  text: string,
  options?: { bold?: boolean; italic?: boolean; sizeHalfPt?: number; color?: string; spaceAfter?: number }
): string {
  const rPr: string[] = [];
  if (options?.bold) rPr.push("<w:b/>");
  if (options?.italic) rPr.push("<w:i/>");
  if (options?.sizeHalfPt) {
    rPr.push(`<w:sz w:val="${options.sizeHalfPt}"/>`);
    rPr.push(`<w:szCs w:val="${options.sizeHalfPt}"/>`);
  }
  if (options?.color) {
    rPr.push(`<w:color w:val="${options.color}"/>`);
  }
  rPr.push('<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>');

  const pPr = `<w:pPr><w:spacing w:after="${options?.spaceAfter ?? 100}" w:line="276" w:lineRule="auto"/></w:pPr>`;
  return `<w:p>${pPr}<w:r><w:rPr>${rPr.join("")}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

/**
 * Generates a real, standards-compliant OOXML Word (.docx) binary buffer using JSZip.
 * Preserves full UTF-8 Vietnamese diacritics and opens cleanly in Word, Google Docs & LibreOffice.
 */
export async function buildTeachingScriptDocxBuffer(
  script: TeachingScriptRecord
): Promise<Buffer> {
  const levelMeta = TEACHING_SCRIPT_LEVELS[script.scriptLevel];
  const bodyParts: string[] = [];

  bodyParts.push(
    paragraphXml(script.title || `Teaching Script: ${script.lessonTitle}`, {
      bold: true,
      sizeHalfPt: 34,
      color: "1D4ED8",
      spaceAfter: 120,
    })
  );
  bodyParts.push(
    paragraphXml(
      `Môn học: ${script.subjectName} | Bài học: ${script.lessonTitle} | Mức độ: ${levelMeta.label}`,
      { sizeHalfPt: 20, color: "475569", spaceAfter: 180 }
    )
  );

  if (script.hasSlideMode && script.slides.length > 0) {
    for (const slide of script.slides) {
      bodyParts.push(
        paragraphXml(`SLIDE ${slide.slideNumber}: ${slide.slideTitle}`, {
          bold: true,
          sizeHalfPt: 26,
          color: "1E40AF",
          spaceAfter: 80,
        })
      );
      if (slide.sourceSlideSummary) {
        bodyParts.push(
          paragraphXml(`Nội dung slide: ${slide.sourceSlideSummary}`, {
            italic: true,
            sizeHalfPt: 19,
            color: "64748B",
            spaceAfter: 100,
          })
        );
      }

      const slideLines = script.lines.filter(
        (l) => l.slideNumber === slide.slideNumber
      );
      for (const line of slideLines) {
        appendLineToDocx(bodyParts, line);
      }
    }
  } else {
    let lastSection = "";
    for (const line of script.lines) {
      if (line.section !== lastSection) {
        lastSection = line.section;
        const meta = TEACHING_SECTION_MAP[line.section];
        bodyParts.push(
          paragraphXml(
            `${meta.label.toUpperCase()} — ${meta.vietnameseLabel}`,
            { bold: true, sizeHalfPt: 24, color: "1D4ED8", spaceAfter: 80 }
          )
        );
      }
      appendLineToDocx(bodyParts, line);
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join("\n    ")}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const zip = new JSZip();
  zip.file("[Content_Types].xml", contentTypesXml);
  zip.file("_rels/.rels", relsXml);
  zip.file("word/document.xml", documentXml);

  const uint8 = await zip.generateAsync({ type: "uint8array" });
  return Buffer.from(uint8);
}

function appendLineToDocx(
  parts: string[],
  line: TeachingScriptRecord["lines"][number]
) {
  parts.push(
    paragraphXml(`• ${line.english}`, {
      bold: true,
      sizeHalfPt: 22,
      color: "0F172A",
      spaceAfter: 40,
    })
  );
  if (line.ipa) {
    parts.push(
      paragraphXml(`  IPA: ${line.ipa}`, {
        italic: true,
        sizeHalfPt: 18,
        color: "2563EB",
        spaceAfter: 30,
      })
    );
  }
  parts.push(
    paragraphXml(`  Tiếng Việt: ${line.vietnamese}`, {
      sizeHalfPt: 20,
      color: "334155",
      spaceAfter: 30,
    })
  );
  parts.push(
    paragraphXml(`  Ngữ cảnh dùng: ${line.teachingContext}`, {
      sizeHalfPt: 18,
      color: "64748B",
      spaceAfter: 40,
    })
  );
  if (line.alternativeExpressions.length > 0) {
    parts.push(
      paragraphXml(
        `  Cách nói khác: ${line.alternativeExpressions.join(" | ")}`,
        { sizeHalfPt: 18, color: "475569", spaceAfter: 40 }
      )
    );
  }
  if (line.vocabulary.length > 0) {
    const vocabLine = line.vocabulary
      .map((v) => `${v.word} (${v.meaning})`)
      .join(", ");
    parts.push(
      paragraphXml(`  Từ vựng: ${vocabLine}`, {
        sizeHalfPt: 18,
        color: "1E40AF",
        spaceAfter: 120,
      })
    );
  }
}
