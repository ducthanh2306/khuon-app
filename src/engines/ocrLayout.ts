export interface OcrSpatialBox {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  script?: string;
}

const CJK_CHAR_RE =
  /[\u3040-\u30FF\u31F0-\u31FF\u4E00-\u9FFF\u3400-\u4DBF\uAC00-\uD7AF]/;
const INVISIBLE_RE = /[\u200B-\u200D\uFEFF\u00AD\u2060]/g;
const WEIRD_SPACES_RE = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;

function cleanBoxText(raw: string): string {
  return raw
    .replace(INVISIBLE_RE, '')
    .replace(WEIRD_SPACES_RE, ' ')
    .normalize('NFC')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function getMedianHeight(boxes: OcrSpatialBox[]): number {
  if (boxes.length === 0) return 24;
  const heights = boxes
    .map((b) => Math.max(8, b.height || 16))
    .sort((a, b) => a - b);
  return heights[Math.floor(heights.length / 2)];
}

/**
 * Determine if two adjacent inline tokens belong together without inserting a space
 * (for contiguous Japanese/Chinese runs where OCR inserts spurious spaces),
 * otherwise join with a single space.
 */
function joinInlineTokens(prev: OcrSpatialBox, next: OcrSpatialBox): string {
  const prevEnd = prev.text.slice(-1);
  const nextStart = next.text.slice(0, 1);
  const gap = next.x - (prev.x + prev.width);
  const minH = Math.max(8, Math.min(prev.height, next.height));

  if (
    CJK_CHAR_RE.test(prevEnd) &&
    CJK_CHAR_RE.test(nextStart) &&
    gap <= minH * 0.45
  ) {
    return `${prev.text}${next.text}`;
  }
  return `${prev.text} ${next.text}`;
}

function mergeRowTokens(row: OcrSpatialBox[], medianH: number): {
  text: string;
  y: number;
  bottom: number;
  height: number;
} {
  const sorted = [...row].sort((a, b) => a.x - b.x);
  let text = sorted[0].text;
  let minY = sorted[0].y;
  let maxBottom = sorted[0].y + sorted[0].height;

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    text = joinInlineTokens(
      { ...prev, text },
      curr
    );
    minY = Math.min(minY, curr.y);
    maxBottom = Math.max(maxBottom, curr.y + curr.height);
  }

  // Enforce strict <= 1 consecutive space on every row
  text = text.replace(/[ \t]{2,}/g, ' ').trim();
  const h = Math.max(medianH * 0.6, maxBottom - minY);
  return { text, y: minY, bottom: maxBottom, height: h };
}

function groupIntoVisualRows(boxes: OcrSpatialBox[], medianH: number): OcrSpatialBox[][] {
  if (boxes.length === 0) return [];
  const byY = [...boxes].sort((a, b) => {
    const cyA = a.y + a.height * 0.5;
    const cyB = b.y + b.height * 0.5;
    if (Math.abs(cyA - cyB) > Math.max(4, Math.min(a.height, b.height) * 0.45)) {
      return cyA - cyB;
    }
    return a.x - b.x;
  });

  const rows: OcrSpatialBox[][] = [];
  for (const box of byY) {
    const boxCy = box.y + box.height * 0.5;
    let placed = false;
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const row = rows[i];
      const avgCy =
        row.reduce((sum, item) => sum + item.y + item.height * 0.5, 0) / row.length;
      const avgH =
        row.reduce((sum, item) => sum + Math.max(8, item.height), 0) / row.length;
      const overlapY =
        Math.min(
          Math.max(...row.map((r) => r.y + r.height)),
          box.y + box.height
        ) - Math.max(Math.min(...row.map((r) => r.y)), box.y);
      const minH = Math.max(8, Math.min(avgH, box.height));

      if (
        overlapY >= minH * 0.42 ||
        Math.abs(boxCy - avgCy) <= Math.max(medianH, minH) * 0.48
      ) {
        row.push(box);
        placed = true;
        break;
      }
    }
    if (!placed) {
      rows.push([box]);
    }
  }
  return rows;
}

/**
 * Split boxes along a clean horizontal gap first, then recursively check
 * whether a band has distinct vertical columns (or widely separated panels).
 */
function splitByHorizontalBands(
  boxes: OcrSpatialBox[],
  medianH: number
): OcrSpatialBox[][] {
  if (boxes.length <= 1) return boxes.length ? [boxes] : [];
  const sorted = [...boxes].sort((a, b) => a.y - b.y);
  const bands: OcrSpatialBox[][] = [];
  let current: OcrSpatialBox[] = [sorted[0]];
  let runningMaxBottom = sorted[0].y + sorted[0].height;

  const bandThreshold = Math.max(8, medianH * 0.85);
  for (let i = 1; i < sorted.length; i += 1) {
    const b = sorted[i];
    if (b.y - runningMaxBottom >= bandThreshold) {
      bands.push(current);
      current = [b];
      runningMaxBottom = b.y + b.height;
    } else {
      current.push(b);
      runningMaxBottom = Math.max(runningMaxBottom, b.y + b.height);
    }
  }
  bands.push(current);
  return bands;
}

function splitBandIntoColumns(
  band: OcrSpatialBox[],
  medianH: number
): OcrSpatialBox[][] {
  if (band.length <= 1) return band.length ? [band] : [];
  const sortedX = [...band].sort((a, b) => a.x - b.x);
  const colGapThreshold = Math.max(14, medianH * 1.75);

  const columns: OcrSpatialBox[][] = [];
  let current: OcrSpatialBox[] = [sortedX[0]];
  let runningMaxRight = sortedX[0].x + sortedX[0].width;

  for (let i = 1; i < sortedX.length; i += 1) {
    const b = sortedX[i];
    if (b.x - runningMaxRight >= colGapThreshold) {
      columns.push(current);
      current = [b];
      runningMaxRight = b.x + b.width;
    } else {
      current.push(b);
      runningMaxRight = Math.max(runningMaxRight, b.x + b.width);
    }
  }
  columns.push(current);

  if (columns.length <= 1) return [band];

  // Decide if vertical columns represent true distinct sections/cards OR a single key-value table:
  // 1) Any column with >= 2 vertical rows means cards/paragraphs stacked side-by-side -> read column-by-column!
  // 2) Or single row whose gaps are very wide (>= 3.6 * medianH) -> separate panels cleanly onto own lines!
  const multiRowInAnyColumn = columns.some(
    (col) => groupIntoVisualRows(col, medianH).length >= 2
  );
  if (multiRowInAnyColumn) {
    return columns;
  }

  let hasWidePanelGap = false;
  for (let i = 1; i < columns.length; i += 1) {
    const prevRight = Math.max(...columns[i - 1].map((b) => b.x + b.width));
    const nextLeft = Math.min(...columns[i].map((b) => b.x));
    if (nextLeft - prevRight >= medianH * 3.6) {
      hasWidePanelGap = true;
      break;
    }
  }

  return hasWidePanelGap ? columns : [band];
}

function layoutSegment(
  boxes: OcrSpatialBox[],
  medianH: number,
  depth = 0
): string[] {
  if (boxes.length === 0) return [];
  if (depth < 4) {
    const hBands = splitByHorizontalBands(boxes, medianH);
    if (hBands.length > 1) {
      return hBands.flatMap((band) => layoutSegment(band, medianH, depth + 1));
    }
    const vCols = splitBandIntoColumns(boxes, medianH);
    if (vCols.length > 1) {
      return vCols.flatMap((col) => layoutSegment(col, medianH, depth + 1));
    }
  }

  const visualRows = groupIntoVisualRows(boxes, medianH);
  const mergedRows = visualRows
    .map((r) => mergeRowTokens(r, medianH))
    .filter((r) => r.text.length > 0);

  if (mergedRows.length === 0) return [];

  // Break paragraphs softly inside a column when vertical line gap is notably larger than tight leading
  const sections: string[] = [];
  let buf: string[] = [mergedRows[0].text];
  for (let i = 1; i < mergedRows.length; i += 1) {
    const gapY = mergedRows[i].y - mergedRows[i - 1].bottom;
    const paraThreshold = Math.max(6, medianH * 0.72);
    if (gapY >= paraThreshold) {
      sections.push(buf.join('\n'));
      buf = [mergedRows[i].text];
    } else {
      buf.push(mergedRows[i].text);
    }
  }
  if (buf.length > 0) {
    sections.push(buf.join('\n'));
  }
  return sections;
}

/**
 * Reconstruct clean, logically segmented text from 2D OCR bounding boxes.
 * Handles multi-region / multi-column images cleanly and enforces max 1 consecutive space.
 */
export function reconstructSmartOcrLayout(boxes: OcrSpatialBox[]): string {
  const cleaned: OcrSpatialBox[] = [];
  for (const box of boxes) {
    const text = cleanBoxText(box.text);
    if (!text) continue;
    cleaned.push({
      ...box,
      text,
      width: Math.max(1, box.width || 1),
      height: Math.max(8, box.height || 16),
    });
  }

  if (cleaned.length === 0) return '';

  const medianH = getMedianHeight(cleaned);
  const sections = layoutSegment(cleaned, medianH, 0)
    .map((sec) => sec.trim())
    .filter(Boolean);

  return sections.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}
