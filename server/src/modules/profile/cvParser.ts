/**
 * Extracts readable text from an uploaded CV buffer (PDF, TXT, or Markdown).
 * Uses `pdf-parse/lib/pdf-parse.js` directly to avoid `pdf-parse` index.js
 * loading bundled sample test PDFs on import.
 */
export async function extractTextFromUpload(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
): Promise<string> {
  const lowerName = originalName.toLowerCase();
  const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');

  if (!isPdf) {
    return normalizeWhitespace(buffer.toString('utf8'));
  }

  // Dynamic import of internal parser module avoids pdf-parse's debug entry bug
  const pdfModule = (await import('pdf-parse/lib/pdf-parse.js')) as {
    default: (dataBuffer: Buffer) => Promise<{ text: string }>;
  };
  const parsed = await pdfModule.default(buffer);
  return normalizeWhitespace(parsed.text ?? '');
}

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
