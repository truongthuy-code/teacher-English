export type ContentSegment =
  | { type: "paragraph"; text: string }
  | { type: "table"; rows: string[][] };

function isMarkdownDividerRow(cells: string[]): boolean {
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, "")))
  );
}

/**
 * Checks whether a line represents a pipe-delimited table row.
 * Handles both standard `| A | B |` and AI-generated rows that occasionally drop outer pipes (`A | B | C`).
 */
function parsePipeRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.includes("|")) return null;

  if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
    const inner = trimmed.slice(1, -1);
    const cells = inner.split("|").map((c) => c.trim());
    return cells.length >= 2 ? cells : null;
  }

  // Fallback for lines where AI kept ` | ` separators between columns (must have >= 1 ` | ` and look structured)
  if (trimmed.startsWith("|")) {
    const cells = trimmed
      .slice(1)
      .split("|")
      .map((c) => c.trim());
    return cells.length >= 2 ? cells : null;
  }

  return null;
}

/**
 * Splits cell text containing `<br>` markers into individual lines for real multi-line table cells.
 */
export function splitCellLines(cellText: string): string[] {
  return cellText
    .split(/\s*<br\s*\/?>\s*/i)
    .map((line) => line.trim())
    .filter((line, idx, arr) => line !== "" || (idx > 0 && arr[idx - 1] !== ""));
}

/**
 * Parses a block's text into an ordered sequence of paragraphs and structured tables.
 * Also splits consecutive tables that have DIFFERENT column counts (e.g. a 4-column schedule table
 * immediately followed by a 2-column worksheet table in Circular 5512 appendices).
 */
export function parseBilingualContentSegments(
  content: string
): ContentSegment[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const segments: ContentSegment[] = [];
  let pendingTableRows: string[][] = [];

  const flushTable = () => {
    if (pendingTableRows.length === 0) return;

    // Group contiguous rows with compatible column count into separate tables
    let group: string[][] = [];
    let currentCols = 0;

    const pushGroup = () => {
      if (group.length === 0) return;
      const maxCols = Math.max(...group.map((r) => r.length));
      const normalized = group.map((r) => {
        if (r.length === maxCols) return r;
        return [...r, ...Array(maxCols - r.length).fill("")];
      });
      segments.push({ type: "table", rows: normalized });
      group = [];
      currentCols = 0;
    };

    for (const row of pendingTableRows) {
      if (isMarkdownDividerRow(row)) continue;
      if (group.length > 0 && row.length !== currentCols) {
        pushGroup();
      }
      group.push(row);
      currentCols = row.length;
    }
    pushGroup();
    pendingTableRows = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushTable();
      continue;
    }

    const row = parsePipeRow(trimmed);
    if (row) {
      pendingTableRows.push(row);
      continue;
    }

    flushTable();
    segments.push({ type: "paragraph", text: trimmed });
  }

  flushTable();
  return segments;
}

/**
 * Computes clean proportional column widths (summing strictly to `totalWidth`)
 * based on table column count and content length (e.g. 26% / 74% for 2-column worksheets).
 */
export function computeTableColumnWidths(
  rows: string[][],
  totalWidth: number
): number[] {
  const colCount = Math.max(1, rows[0]?.length ?? 1);
  if (colCount === 1) return [totalWidth];

  if (colCount === 2) {
    // Check average text length of col 0 vs col 1 to distinguish worksheet/rubric tables vs equal tables
    const avg0 =
      rows.reduce((sum, r) => sum + (r[0]?.length ?? 0), 0) / rows.length;
    const avg1 =
      rows.reduce((sum, r) => sum + (r[1]?.length ?? 0), 0) / rows.length;

    let ratio0 = 0.3;
    if (avg1 > avg0 * 2.2) {
      ratio0 = 0.25; // Worksheet / Answer Key: narrow task column, wide content column
    } else if (avg0 > avg1 * 1.6) {
      ratio0 = 0.58; // Inclusive worksheet ("Em làm gì?" | "Em chọn")
    } else {
      ratio0 = 0.42;
    }
    const w0 = Math.round(totalWidth * ratio0);
    return [w0, totalWidth - w0];
  }

  // 3+ columns: proportional to sqrt(avg content length) with minimum floor of 13% per column
  const weights = Array.from({ length: colCount }, (_, colIdx) => {
    const avgLen =
      rows.reduce((sum, r) => sum + (r[colIdx]?.length ?? 0), 0) / rows.length;
    return Math.max(4, Math.sqrt(Math.max(4, avgLen)));
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const rawWidths = weights.map((w) =>
    Math.max(Math.round(totalWidth * 0.13), Math.round((w / totalWeight) * totalWidth))
  );

  // Normalize exact sum to totalWidth
  const currentSum = rawWidths.reduce((a, b) => a + b, 0);
  const diff = totalWidth - currentSum;
  rawWidths[rawWidths.length - 1] += diff;
  return rawWidths;
}
