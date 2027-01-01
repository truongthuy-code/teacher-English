"use client";

import {
  BILINGUAL_ENGLISH_LEVELS,
  BILINGUAL_LAYOUT_MODES,
} from "@/lib/ai/bilingual-lesson/schemas";
import {
  parseBilingualContentSegments,
  splitCellLines,
} from "@/lib/ai/bilingual-lesson/table-parser";
import type {
  BilingualLayoutMode,
  BilingualLessonPlanRecord,
} from "@/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatRichContentToHtml(text: string, variant: "vi" | "en"): string {
  const segments = parseBilingualContentSegments(text);
  return segments
    .map((seg) => {
      if (seg.type === "table") {
        const rowsHtml = seg.rows
          .map((row, rIdx) => {
            const tag = rIdx === 0 ? "th" : "td";
            const cells = row
              .map((cell) => {
                const lines = splitCellLines(cell);
                const inner =
                  lines.length > 0
                    ? lines.map((l) => `<div>${escapeHtml(l)}</div>`).join("")
                    : "&nbsp;";
                return `<${tag}>${inner}</${tag}>`;
              })
              .join("");
            return `<tr>${cells}</tr>`;
          })
          .join("");
        return `<table class="inner-table inner-table-${variant}"><tbody>${rowsHtml}</tbody></table>`;
      }
      return `<p class="body-line">${escapeHtml(seg.text)}</p>`;
    })
    .join("");
}

/**
 * Opens a clean print-to-PDF window for a bilingual lesson plan
 * supporting both Two-Column (Landscape) and Interleaved (Portrait) layouts,
 * with embedded lesson-plan tables rendered as real bordered HTML tables.
 */
export function openBilingualPlanPrintPdf(
  plan: BilingualLessonPlanRecord,
  layoutMode: BilingualLayoutMode
): boolean {
  if (typeof window === "undefined") return false;

  const isTwoCol = layoutMode === "two_column";
  const levelMeta = BILINGUAL_ENGLISH_LEVELS[plan.englishLevel];
  const layoutMeta = BILINGUAL_LAYOUT_MODES[layoutMode];

  const mainContentHtml = isTwoCol
    ? `
      <table class="bilingual-table">
        <thead>
          <tr>
            <th style="width: 50%; background: #1e3a8a;">TIẾNG VIỆT (Giáo án gốc)</th>
            <th style="width: 50%; background: #1d4ed8;">ENGLISH (Bilingual Lesson Plan)</th>
          </tr>
        </thead>
        <tbody>
          ${plan.blocks
            .map(
              (block) => `
            <tr class="section-row">
              <td colspan="2">${escapeHtml(block.sectionTitleVi)} &nbsp;|&nbsp; ${escapeHtml(
                block.sectionTitleEn
              )}</td>
            </tr>
            <tr>
              <td class="col-vi">${formatRichContentToHtml(block.vietnamese, "vi")}</td>
              <td class="col-en">
                ${formatRichContentToHtml(block.english, "en")}
                ${
                  block.classroomCues.length > 0
                    ? `<div class="cues"><strong>Classroom Cues:</strong><ul>${block.classroomCues
                        .map((c) => `<li>"${escapeHtml(c)}"</li>`)
                        .join("")}</ul></div>`
                    : ""
                }
              </td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `
    : plan.blocks
        .map(
          (block) => `
      <section class="interleaved-block">
        <h2>${escapeHtml(block.sectionTitleVi)} — ${escapeHtml(block.sectionTitleEn)}</h2>
        <div class="lang-label vi-label">Tiếng Việt (Bản gốc)</div>
        <div class="vi-box">${formatRichContentToHtml(block.vietnamese, "vi")}</div>
        <div class="lang-label en-label">English (Bilingual Version)</div>
        <div class="en-box">${formatRichContentToHtml(block.english, "en")}</div>
        ${
          block.classroomCues.length > 0
            ? `<div class="cues"><strong>Classroom Cues:</strong> ${block.classroomCues
                .map((c) => `"${escapeHtml(c)}"`)
                .join(" • ")}</div>`
            : ""
        }
      </section>
    `
        )
        .join("");

  const glossaryHtml =
    plan.includeGlossary && plan.glossary.length > 0
      ? `
      <section class="glossary-section">
        <h3>BẢNG THUẬT NGỮ CHUYÊN MÔN — SUBJECT GLOSSARY</h3>
        <table class="glossary-table">
          <thead>
            <tr>
              <th>Thuật ngữ Tiếng Anh</th>
              <th>IPA & Loại từ</th>
              <th>Nghĩa Tiếng Việt</th>
              <th>Ví dụ sử dụng trên lớp</th>
            </tr>
          </thead>
          <tbody>
            ${plan.glossary
              .map(
                (item) => `
              <tr>
                <td><strong>${escapeHtml(item.termEn)}</strong></td>
                <td>${escapeHtml(item.ipa)} ${
                  item.wordType ? `(${escapeHtml(item.wordType)})` : ""
                }</td>
                <td>${escapeHtml(item.termVi)}</td>
                <td><em>${escapeHtml(item.usageExample || "—")}</em></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </section>
    `
      : "";

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(plan.titleVi)} — Giáo án song ngữ</title>
  <style>
    @page { size: A4 ${isTwoCol ? "landscape" : "portrait"}; margin: 12mm; }
    body { font-family: "Times New Roman", Georgia, serif; color: #0f172a; margin: 18px; line-height: 1.45; font-size: 13px; }
    header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 16px; }
    .kicker { font-size: 11px; font-weight: 700; color: #2563eb; letter-spacing: 0.08em; text-transform: uppercase; font-family: "Segoe UI", Arial, sans-serif; }
    h1 { margin: 4px 0; font-size: 20px; color: #0f172a; }
    .title-en { font-size: 15px; font-weight: 600; font-style: italic; color: #1d4ed8; margin-bottom: 6px; }
    .meta { font-size: 12px; color: #475569; }
    .bilingual-table, .glossary-table { width: 100%; border-collapse: collapse; margin-bottom: 18px; table-layout: fixed; }
    .bilingual-table > thead > tr > th, .glossary-table th { color: #ffffff; text-align: left; padding: 8px 10px; font-size: 12px; border: 1px solid #cbd5e1; font-family: "Segoe UI", Arial, sans-serif; }
    .glossary-table th { background: #0f172a; }
    .bilingual-table > tbody > tr > td, .glossary-table td { vertical-align: top; padding: 8px 10px; border: 1px solid #cbd5e1; word-wrap: break-word; }
    .section-row td { background: #eff6ff; color: #1e40af; font-weight: 700; font-size: 13px; }
    .body-line { margin: 0 0 5px; }
    .inner-table { width: 100%; border-collapse: collapse; margin: 8px 0 10px; font-size: 11.5px; }
    .inner-table th, .inner-table td { border: 1px solid #64748b; padding: 5px 7px; vertical-align: top; text-align: left; word-wrap: break-word; }
    .inner-table-vi th { background: #f1f5f9; color: #0f172a; font-weight: 700; }
    .inner-table-en th { background: #dbeafe; color: #1e3a8a; font-weight: 700; }
    .interleaved-block { margin-bottom: 18px; page-break-inside: auto; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; }
    .interleaved-block h2 { margin: 0 0 10px; font-size: 14px; color: #1e40af; border-left: 4px solid #2563eb; padding-left: 8px; }
    .lang-label { font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; font-family: "Segoe UI", Arial, sans-serif; }
    .vi-label { color: #475569; }
    .en-label { color: #1d4ed8; margin-top: 10px; }
    .en-box { background: #f8fafc; border-left: 3px solid #93c5fd; padding: 8px 10px; border-radius: 4px; }
    .cues { margin-top: 8px; padding: 6px 8px; background: #eff6ff; border-radius: 6px; font-size: 12px; color: #1e40af; }
    .cues ul { margin: 4px 0 0 18px; padding: 0; }
    .glossary-section { page-break-before: auto; margin-top: 18px; }
    .glossary-section h3 { font-size: 14px; color: #1e3a8a; margin-bottom: 8px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <header>
    <div class="kicker">Giáo án song ngữ Việt – Anh • Bilingual Lesson Plan</div>
    <h1>${escapeHtml(plan.titleVi)}</h1>
    ${plan.titleEn ? `<div class="title-en">${escapeHtml(plan.titleEn)}</div>` : ""}
    <div class="meta">
      Môn học: ${escapeHtml(plan.subjectName || "Chuyên môn")} • Cấp/Lớp: ${escapeHtml(
        plan.gradeLevel || "THPT"
      )} • Mức độ: ${escapeHtml(levelMeta.label)} • Bố cục: ${escapeHtml(
        layoutMeta.shortLabel
      )}
    </div>
  </header>
  ${mainContentHtml}
  ${glossaryHtml}
</body>
</html>`;

  const win = window.open("", "_blank", "width=1080,height=800");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  window.setTimeout(() => {
    win.print();
  }, 350);
  return true;
}
