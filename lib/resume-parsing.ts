import JSZip from "jszip";
import mammoth from "mammoth";

/** SEC-07 limits on parsing untrusted resume files. */
export const RESUME_MAX_PAGES = 10;
const PARSE_TIMEOUT_MS = 10_000;
const DOCX_MAX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;

export type ResumeKind = "pdf" | "docx" | "text";

export class ResumeRejectedError extends Error {}

/** Decides the file type from its first bytes, not from the client-supplied name or MIME type. */
export function detectResumeKind(bytes: Uint8Array, fileName: string): ResumeKind | null {
  const startsWith = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  const name = fileName.toLowerCase();
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith([0x50, 0x4b, 0x03, 0x04]) && name.endsWith(".docx")) return "docx"; // ZIP container
  if (/\.(txt|md|markdown)$/.test(name)) {
    // Plain text must not contain NUL bytes in the first 4 KB (a cheap binary check).
    return bytes.subarray(0, 4096).includes(0) ? null : "text";
  }
  return null;
}

function withTimeout<T>(work: Promise<T>, onTimeout?: () => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout?.();
      reject(new ResumeRejectedError("This file took too long to read. Try a simpler PDF or DOCX."));
    }, PARSE_TIMEOUT_MS);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Loaded on first use, not at module load: this module is imported by every career
 * server action, so a PDF-library failure must not take down unrelated actions.
 *
 * `pdf-parse/worker` must load before `pdf-parse`. It imports `@napi-rs/canvas`
 * statically (so serverless bundlers ship it) and sets the DOMMatrix / Path2D /
 * ImageData globals pdf.js needs in Node. Without it, Vercel fails with
 * "DOMMatrix is not defined".
 */
async function loadPdfParse() {
  const { CanvasFactory } = await import("pdf-parse/worker");
  const { PDFParse } = await import("pdf-parse");
  return { PDFParse, CanvasFactory };
}

async function extractPdf(buffer: Buffer): Promise<string> {
  const { PDFParse, CanvasFactory } = await loadPdfParse();
  const parser = new PDFParse({ data: buffer, CanvasFactory });
  try {
    // Only the first pages are parsed, so a huge PDF can't tie up the server.
    const result = await withTimeout(parser.getText({ first: RESUME_MAX_PAGES }), () => void parser.destroy());
    if (result.total > RESUME_MAX_PAGES) {
      throw new ResumeRejectedError(`Resumes can be up to ${RESUME_MAX_PAGES} pages. This file has ${result.total}.`);
    }
    return result.text;
  } finally {
    await parser.destroy().catch(() => {});
  }
}

async function extractDocx(buffer: Buffer): Promise<string> {
  // Reject decompression bombs before handing the file to mammoth.
  const zip = await JSZip.loadAsync(buffer);
  let uncompressed = 0;
  zip.forEach((_path, entry) => {
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
    uncompressed += size;
  });
  if (uncompressed > DOCX_MAX_UNCOMPRESSED_BYTES) {
    throw new ResumeRejectedError("This DOCX file is too large to read. Try saving it as a PDF.");
  }
  if (!zip.file("word/document.xml")) throw new ResumeRejectedError("This doesn't look like a Word document.");
  return (await withTimeout(mammoth.extractRawText({ buffer }))).value;
}

/** Extracts plain text. Throws ResumeRejectedError with a user-facing message, or another error if parsing fails. */
export async function extractResumeText(buffer: Buffer, kind: ResumeKind): Promise<string> {
  if (kind === "pdf") return extractPdf(buffer);
  if (kind === "docx") return extractDocx(buffer);
  return buffer.toString("utf8");
}
