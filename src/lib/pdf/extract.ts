import crypto from "crypto";
import { extractText, getDocumentProxy } from "unpdf";

export interface ExtractedPdfResult {
  text: string;
  pageCount: number;
  fileHash: string;
  wordCount: number;
}

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB per resume

export function computeFileHash(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractTextFromPdfBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedPdfResult> {
  if (!buffer || buffer.length === 0) {
    throw new Error(`"${fileName}" is empty (0 bytes).`);
  }

  if (buffer.length > MAX_PDF_BYTES) {
    throw new Error(`"${fileName}" exceeds the 10 MB limit per resume.`);
  }

  const header = buffer.subarray(0, 5).toString("ascii");
  if (!header.startsWith("%PDF-")) {
    throw new Error(
      `"${fileName}" does not appear to be a valid PDF file (missing %PDF header).`
    );
  }

  const fileHash = computeFileHash(buffer);

  try {
    const uint8 = new Uint8Array(
      buffer.buffer,
      buffer.byteOffset,
      buffer.byteLength
    );
    const pdf = await getDocumentProxy(uint8);
    const { totalPages, text } = await extractText(pdf, { mergePages: true });

    const cleanText = normalizeExtractedText(text || "");
    const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;

    if (wordCount < 15) {
      throw new Error(
        `"${fileName}" contains little or no selectable text (it may be a scanned/image-only PDF). Please upload a text-based PDF resume.`
      );
    }

    return {
      text: cleanText,
      pageCount: totalPages || 1,
      fileHash,
      wordCount,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown PDF parsing error";
    if (message.includes("selectable text") || message.includes("valid PDF")) {
      throw err;
    }
    if (/password|encrypt/i.test(message)) {
      throw new Error(
        `"${fileName}" is password-protected or encrypted. Please upload an unlocked PDF.`
      );
    }
    throw new Error(`Failed to extract text from "${fileName}": ${message}`);
  }
}
