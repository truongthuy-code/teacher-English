"use client";

import {
  BILINGUAL_ENGLISH_LEVELS,
  BILINGUAL_LAYOUT_MODES,
} from "@/lib/ai/bilingual-lesson/schemas";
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

function formatTextToHtml(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '<div class="spacer"></div>';
      return `<p class="body-line">${escapeHtml(trimmed)}</p>`;
    })
    .join("");
}

/**
 * Opens a clean print-to-PDF window for a bilingual lesson plan
 * supporting both Two-Column (Landscape) and Interleaved (Portrait) layouts.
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
              <td class="col-vi">${formatTextToHtml(block.vietnamese)}</td>
              <td class="col-en">
                ${formatTextToHtml(block.english)}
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
        <div class="lang-label vi-label">Tiếng Việt</div>
        <div class="vi-box">${formatTextToHtml(block.vietnamese)}</div>
        <div class="lang-label en-label">English</div>
        <div class="en-box">${formatTextToHtml(block.english)}</div>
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
    @page { size: A4 ${isTwoCol ? "landscape" : "portrait"}; margin: 14mm; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 20px; line-height: 1.5; font-size: 13px; }
    header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 18px; }
    .kicker { font-size: 11px; font-weight: 700; color: #2563eb; letter-spacing: 0.08em; text-transform: uppercase; }
    h1 { margin: 4px 0; font-size: 20px; color: #0f172a; }
    .title-en { font-size: 15px; font-weight: 600; font-style: italic; color: #1d4ed8; margin-bottom: 6px; }
    .meta { font-size: 12px; color: #475569; }
    .bilingual-table, .glossary-table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    .bilingual-table th, .glossary-table th { color: #ffffff; text-align: left; padding: 8px 10px; font-size: 12px; border: 1px solid #cbd5e1; }
    .glossary-table th { background: #0f172a; }
    .bilingual-table td, .glossary-table td { vertical-align: top; padding: 8px 10px; border: 1px solid #cbd5e1; }
    .section-row td { background: #eff6ff; color: #1e40af; font-weight: 700; font-size: 13px; }
    .body-line { margin: 0 0 5px; }
    .spacer { height: 6px; }
    .interleaved-block { margin-bottom: 18px; page-break-inside: avoid; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; }
    .interleaved-block h2 { margin: 0 0 10px; font-size: 14px; color: #1e40af; border-left: 4px solid #2563eb; padding-left: 8px; }
    .lang-label { font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; }
    .vi-label { color: #475569; }
    .en-label { color: #1d4ed8; margin-top: 8px; }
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

  const win = window.open("", "_blank", "width=1040,height=780");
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
