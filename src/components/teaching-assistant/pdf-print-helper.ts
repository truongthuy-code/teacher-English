"use client";

import {
  TEACHING_SCRIPT_LEVELS,
  TEACHING_SECTION_MAP,
} from "@/lib/ai/teaching-script/schemas";
import type { TeachingScriptRecord } from "@/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Opens a clean print-to-PDF formatted document with full Unicode Vietnamese support.
 */
export function openTeachingScriptPrintPdf(script: TeachingScriptRecord): boolean {
  if (typeof window === "undefined") return false;

  const levelMeta = TEACHING_SCRIPT_LEVELS[script.scriptLevel];
  const renderLine = (line: TeachingScriptRecord["lines"][number]) => {
    const alts =
      line.alternativeExpressions.length > 0
        ? `<div class="meta"><strong>Cách nói khác:</strong> ${escapeHtml(
            line.alternativeExpressions.join(" | ")
          )}</div>`
        : "";
    const vocab =
      line.vocabulary.length > 0
        ? `<div class="meta"><strong>Từ vựng:</strong> ${escapeHtml(
            line.vocabulary.map((v) => `${v.word} (${v.meaning})`).join(", ")
          )}</div>`
        : "";

    return `
      <div class="line-card">
        <div class="en">${escapeHtml(line.english)}</div>
        ${line.ipa ? `<div class="ipa">${escapeHtml(line.ipa)}</div>` : ""}
        <div class="vi">${escapeHtml(line.vietnamese)}</div>
        <div class="meta"><strong>Ngữ cảnh giảng dạy:</strong> ${escapeHtml(
          line.teachingContext
        )}</div>
        ${alts}
        ${vocab}
      </div>
    `;
  };

  let bodyHtml = "";
  if (script.hasSlideMode && script.slides.length > 0) {
    for (const slide of script.slides) {
      const slideLines = script.lines.filter(
        (l) => l.slideNumber === slide.slideNumber
      );
      bodyHtml += `
        <section class="group">
          <h2>Slide ${slide.slideNumber}: ${escapeHtml(slide.slideTitle)}</h2>
          ${
            slide.sourceSlideSummary
              ? `<p class="slide-cue">${escapeHtml(slide.sourceSlideSummary)}</p>`
              : ""
          }
          ${slideLines.map(renderLine).join("")}
        </section>
      `;
    }
  } else {
    let lastSection = "";
    for (const line of script.lines) {
      if (line.section !== lastSection) {
        if (lastSection) bodyHtml += "</section>";
        lastSection = line.section;
        const meta = TEACHING_SECTION_MAP[line.section];
        bodyHtml += `<section class="group"><h2>${escapeHtml(
          meta.label
        )} — ${escapeHtml(meta.vietnameseLabel)}</h2>`;
      }
      bodyHtml += renderLine(line);
    }
    if (lastSection) bodyHtml += "</section>";
  }

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(script.title)} — Teacher English AI</title>
  <style>
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 28px; line-height: 1.5; }
    header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { margin: 0 0 6px; font-size: 20px; color: #1d4ed8; }
    .sub { font-size: 12px; color: #475569; }
    .group { margin-bottom: 18px; page-break-inside: avoid; }
    h2 { font-size: 14px; text-transform: uppercase; color: #1e40af; border-left: 4px solid #2563eb; padding-left: 8px; margin: 14px 0 8px; }
    .slide-cue { font-size: 12px; color: #64748b; font-style: italic; margin: 0 0 8px; }
    .line-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; }
    .en { font-size: 14px; font-weight: 700; color: #0f172a; }
    .ipa { font-size: 11px; color: #2563eb; margin-top: 2px; }
    .vi { font-size: 13px; color: #334155; margin-top: 4px; }
    .meta { font-size: 11px; color: #64748b; margin-top: 3px; }
    @media print { body { margin: 14mm; } }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(script.title)}</h1>
    <div class="sub">Môn học: ${escapeHtml(script.subjectName)} • Bài học: ${escapeHtml(
      script.lessonTitle
    )} • ${escapeHtml(levelMeta.label)}</div>
  </header>
  ${bodyHtml}
</body>
</html>`;

  const win = window.open("", "_blank", "width=920,height=740");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  window.setTimeout(() => {
    win.print();
  }, 250);
  return true;
}
