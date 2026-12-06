import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
  hasEOL: boolean;
}

/**
 * Extracts line-accurate plain text from a PDF, TXT, or Markdown CV directly in the browser.
 * Preserving real line breaks (via Y-coordinates & hasEOL) is critical so the section-aware
 * parser can separate Education, Experience, Projects, and Skills cleanly.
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
    const content = await page.getTextContent();

    const items: PositionedTextItem[] = [];
    for (const raw of content.items) {
      if (!('str' in raw) || !raw.str) continue;
      const transform = Array.isArray(raw.transform) ? raw.transform : [1, 0, 0, 1, 0, 0];
      items.push({
        str: raw.str,
        x: Number(transform[4] ?? 0),
        y: Number(transform[5] ?? 0),
        hasEOL: Boolean(raw.hasEOL),
      });
    }

    // Group items onto visual lines using Y-coordinate buckets (~3pt tolerance)
    items.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3) return b.y - a.y;
      return a.x - b.x;
    });

    const lines: string[] = [];
    let currentLine: string[] = [];
    let currentY: number | null = null;

    for (const item of items) {
      if (currentY !== null && Math.abs(item.y - currentY) > 3) {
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

    pageTexts.push(lines.filter(Boolean).join('\n'));
  }

  const extracted = normalizeLines(pageTexts.join('\n\n'));
  if (!extracted) {
    throw new Error(
      'Could not read text from this PDF (it may be a scanned image). Please paste your CV text below.',
    );
  }
  return extracted;
}

function normalizeLines(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
