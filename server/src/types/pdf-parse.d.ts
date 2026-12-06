declare module 'pdf-parse/lib/pdf-parse.js' {
  function pdfParse(dataBuffer: Buffer): Promise<{
    numpages: number;
    text: string;
  }>;
  export default pdfParse;
}
