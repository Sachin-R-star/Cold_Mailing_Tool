import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  hasEOL: boolean;
}

/**
 * Extracts line-accurate plain text from a PDF, TXT, or Markdown CV directly in the browser.
 * Handles both single-column and two-column PDF layouts so left/right sections never interleave.
 */
export async function extractCvTextInBrowser(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');

  if (!isPdf) {
    return normalizeLines(await file.text());
  }

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;

  const pageTexts: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();

    const items: PositionedTextItem[] = [];
    for (const raw of content.items) {
      if (!('str' in raw) || !raw.str.trim()) continue;
      const transform = Array.isArray(raw.transform) ? raw.transform : [1, 0, 0, 1, 0, 0];
      items.push({
        str: raw.str,
        x: Number(transform[4] ?? 0),
        y: Number(transform[5] ?? 0),
        width: 'width' in raw ? Number(raw.width ?? 0) : 0,
        hasEOL: Boolean(raw.hasEOL),
      });
    }

    const lines = extractPageLines(items, viewport.width);
    pageTexts.push(lines.join('\n'));
  }

  const extracted = normalizeLines(pageTexts.join('\n\n'));
  if (!extracted) {
    throw new Error(
      'Could not read text from this PDF (it may be a scanned image). Please paste your CV text below.',
    );
  }
  return extracted;
}

function extractPageLines(items: PositionedTextItem[], pageWidth: number): string[] {
  if (items.length === 0) return [];

  // Detect two-column layout: if substantial items start past 45% width AND
  // there are few items spanning across the center gutter (42%..54% of pageWidth)
  const midX = pageWidth * 0.48;
  const leftItems = items.filter((it) => it.x + it.width * 0.5 < midX);
  const rightItems = items.filter((it) => it.x >= midX * 0.92);
  const crossingItems = items.filter((it) => it.x < midX * 0.85 && it.x + it.width > midX * 1.12);

  const isTwoColumn =
    leftItems.length >= 12 &&
    rightItems.length >= 12 &&
    crossingItems.length <= Math.max(3, Math.floor(items.length * 0.05));

  if (isTwoColumn) {
    // Keep full-width header (top 18% of page) first, then left column, then right column
    const maxY = Math.max(...items.map((i) => i.y));
    const headerThreshold = maxY - 120;
    const headerItems = items.filter((it) => it.y >= headerThreshold);
    const bodyLeft = leftItems.filter((it) => it.y < headerThreshold);
    const bodyRight = rightItems.filter((it) => it.y < headerThreshold);

    return [
      ...groupItemsIntoLines(headerItems),
      ...groupItemsIntoLines(bodyLeft),
      ...groupItemsIntoLines(bodyRight),
    ];
  }

  return groupItemsIntoLines(items);
}

function groupItemsIntoLines(items: PositionedTextItem[]): string[] {
  if (items.length === 0) return [];

  const sorted = items.slice().sort((a, b) => {
    if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: string[] = [];
  let currentLine: string[] = [];
  let currentY: number | null = null;

  for (const item of sorted) {
    if (currentY !== null && Math.abs(item.y - currentY) > 4) {
      lines.push(currentLine.join(' ').trim());
      currentLine = [];
    }
    currentY = item.y;
    currentLine.push(item.str);
    if (item.hasEOL) {
      lines.push(currentLine.join(' ').trim());
      currentLine = [];
      currentY = null;
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine.join(' ').trim());
  }

  return lines.filter(Boolean);
}

function normalizeLines(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/[\u2022\u25cf\u25e6\u25aa\u25b8\uf0b7]/g, '• ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
