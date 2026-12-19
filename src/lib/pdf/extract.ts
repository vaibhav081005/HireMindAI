import crypto from "crypto";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { getServerConfig } from "../env";

export interface ExtractedPdfResult {
  text: string;
  pageCount: number;
  fileHash: string;
  wordCount: number;
}

export type SupportedImageMime = "image/png" | "image/jpeg" | "image/webp";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB per resume

export function computeFileHash(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export function detectImageMimeType(buffer: Buffer): SupportedImageMime | null {
  if (buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return "image/png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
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
    // Copy bytes so pdfjs/unpdf never detaches the caller's Buffer
    const uint8 = Uint8Array.from(buffer);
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

const OCR_PROMPT =
  "Transcribe ALL visible text from this CV / resume document image verbatim, preserving section headings, dates, skills, experience, projects, education, and contact details. Return only the plain extracted text without commentary or fabricated details.";

export async function extractTextFromImageBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedPdfResult> {
  if (!buffer || buffer.length === 0) {
    throw new Error(`"${fileName}" is empty (0 bytes).`);
  }
  if (buffer.length > MAX_PDF_BYTES) {
    throw new Error(`"${fileName}" exceeds the 10 MB limit per resume.`);
  }

  const mimeType = detectImageMimeType(buffer);
  if (!mimeType) {
    throw new Error(
      `"${fileName}" is not a valid PNG, JPEG, or WEBP image.`
    );
  }

  const cfg = getServerConfig();
  if (!cfg.geminiKey && !cfg.openaiKey) {
    throw new Error(
      `Image CV extraction for "${fileName}" requires GEMINI_API_KEY or OPENAI_API_KEY. Please upload a text-based PDF resume or configure an AI Vision key.`
    );
  }

  const fileHash = computeFileHash(buffer);
  const base64 = buffer.toString("base64");
  let rawText = "";

  if (cfg.geminiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.geminiModel)}:generateContent`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": cfg.geminiKey,
      },
      signal: AbortSignal.timeout(35_000),
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: OCR_PROMPT },
              { inlineData: { mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Vision OCR failed for "${fileName}" (${res.status}): ${body.slice(0, 160)}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } else if (cfg.openaiKey) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.openaiKey}`,
      },
      signal: AbortSignal.timeout(35_000),
      body: JSON.stringify({
        model: cfg.openaiModel,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: OCR_PROMPT },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64}` },
              },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Vision OCR failed for "${fileName}" (${res.status}): ${body.slice(0, 160)}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    rawText = data.choices?.[0]?.message?.content || "";
  }

  const cleanText = normalizeExtractedText(rawText);
  const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;
  if (wordCount < 10) {
    throw new Error(
      `Could not extract readable CV text from image "${fileName}". Please upload a clearer document image or a text-based PDF.`
    );
  }

  return {
    text: cleanText,
    pageCount: 1,
    fileHash,
    wordCount,
  };
}

export function isZipDocxBuffer(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
  );
}

export async function extractTextFromDocxBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedPdfResult> {
  if (!buffer || buffer.length === 0) {
    throw new Error(`"${fileName}" is empty (0 bytes).`);
  }
  if (buffer.length > MAX_PDF_BYTES) {
    throw new Error(`"${fileName}" exceeds the 10 MB limit per resume.`);
  }
  if (!isZipDocxBuffer(buffer)) {
    throw new Error(
      `"${fileName}" does not appear to be a valid .docx document.`
    );
  }

  const fileHash = computeFileHash(buffer);

  try {
    const result = await mammoth.extractRawText({ buffer });
    const cleanText = normalizeExtractedText(result.value || "");
    const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;

    if (wordCount < 15) {
      throw new Error(
        `"${fileName}" contains little or no readable text. Please upload a text-based DOCX or PDF resume.`
      );
    }

    return {
      text: cleanText,
      pageCount: 1,
      fileHash,
      wordCount,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown DOCX parsing error";
    if (message.includes("readable text") || message.includes("valid .docx")) {
      throw err;
    }
    throw new Error(`Failed to extract text from "${fileName}": ${message}`);
  }
}

export async function extractResumeText(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedPdfResult & { contentType: string }> {
  const imageMime = detectImageMimeType(buffer);
  if (imageMime || /\.(png|jpe?g|webp)$/i.test(fileName)) {
    const extracted = await extractTextFromImageBuffer(buffer, fileName);
    return { ...extracted, contentType: imageMime || "image/png" };
  }
  if (/\.docx$/i.test(fileName) || isZipDocxBuffer(buffer)) {
    const extracted = await extractTextFromDocxBuffer(buffer, fileName);
    return {
      ...extracted,
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }
  const extracted = await extractTextFromPdfBuffer(buffer, fileName);
  return { ...extracted, contentType: "application/pdf" };
}

export interface ExtractedResumeSegment {
  text: string;
  fileHash: string;
  fileName: string;
  contentType: string;
  wordCount: number;
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const EXPLICIT_DIVIDER_RE = /^(?:={4,}|-{4,}|_{4,}|(?:resume|cv|candidate)\s*#?\s*\d+\b.*)$/i;
const NAME_LINE_RE = /^[A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+){1,3}$/;

export function computeTextHash(text: string): string {
  return crypto.createHash("sha256").update(text.trim().toLowerCase()).digest("hex");
}

function isLikelyNameLine(line: string): boolean {
  const withoutIndex = line.trim().replace(/^[\d•\-*▪◦●.\s):]+/, "").trim();
  const clean = withoutIndex.replace(/[|,].*$/, "").trim();
  if (clean.length < 4 || clean.length > 45) return false;
  if (
    /@|http|www\.|\d{4}|\b(resume|summary|experience|education|skills|projects|objective|certifications|qualifications|developer|engineer|designer|manager|analyst|architect|graduate|fresher)\b/i.test(
      clean
    )
  ) {
    return false;
  }
  return NAME_LINE_RE.test(clean);
}

/**
 * Splits a compiled multi-resume document (e.g. 25 resumes pasted into one DOCX or PDF)
 * into individual resume text blocks using explicit dividers and distinct candidate email headers.
 */
export function splitMultiResumeText(rawText: string): string[] {
  const normalized = normalizeExtractedText(rawText);
  if (!normalized) return [];

  const lines = normalized.split(/\r?\n/);
  const splitIndices = new Set<number>();
  let currentEmail: string | null = null;
  let lastSplitLine = 0;
  let wordsSinceLastSplit = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    if (i > 0 && EXPLICIT_DIVIDER_RE.test(trimmed) && wordsSinceLastSplit >= 15) {
      splitIndices.add(i);
      lastSplitLine = i;
      wordsSinceLastSplit = 0;
      currentEmail = null;
      continue;
    }

    const emailMatch = trimmed.match(EMAIL_RE);
    if (emailMatch) {
      const email = emailMatch[0].toLowerCase();
      if (currentEmail && email !== currentEmail && wordsSinceLastSplit >= 15) {
        // Walk back up to 5 non-empty lines to include the candidate's Name line above the email
        let startIdx = i;
        let checked = 0;
        for (let k = i - 1; k > lastSplitLine && checked < 5; k -= 1) {
          const prev = lines[k].trim();
          if (!prev) continue;
          checked += 1;
          if (isLikelyNameLine(prev)) {
            startIdx = k;
            break;
          }
        }
        splitIndices.add(startIdx);
        lastSplitLine = startIdx;
        wordsSinceLastSplit = 0;
      }
      currentEmail = email;
    }

    wordsSinceLastSplit += trimmed.split(/\s+/).length;
  }

  if (splitIndices.size === 0) {
    return [normalized];
  }

  const boundaries = [0, ...Array.from(splitIndices).sort((a, b) => a - b), lines.length];
  const segments: string[] = [];

  for (let b = 0; b < boundaries.length - 1; b += 1) {
    const chunk = lines
      .slice(boundaries[b], boundaries[b + 1])
      .filter((l) => !EXPLICIT_DIVIDER_RE.test(l.trim()))
      .join("\n")
      .trim();
    const words = chunk ? chunk.split(/\s+/).length : 0;
    if (words >= 15) {
      segments.push(chunk);
    }
  }

  return segments.length > 0 ? segments : [normalized];
}

async function extractPdfPageTexts(
  buffer: Buffer,
  fileName: string
): Promise<{ pages: string[]; fileHash: string }> {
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
    const uint8 = Uint8Array.from(buffer);
    const pdf = await getDocumentProxy(uint8);
    const { text } = await extractText(pdf, { mergePages: false });
    const pages = (Array.isArray(text) ? text : [text || ""])
      .map((p) => normalizeExtractedText(p || ""))
      .filter(Boolean);

    const totalWords = pages.join(" ").split(/\s+/).filter(Boolean).length;
    if (totalWords < 15) {
      throw new Error(
        `"${fileName}" contains little or no selectable text (it may be a scanned/image-only PDF). Please upload a text-based PDF resume.`
      );
    }
    return { pages, fileHash };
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

/**
 * Extracts one or more individual resumes from a single uploaded file (PDF, DOCX, or CV image).
 * If a compiled packet contains multiple resumes, each resume is returned as its own segment.
 */
export async function extractResumeSegments(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedResumeSegment[]> {
  const imageMime = detectImageMimeType(buffer);
  if (imageMime || /\.(png|jpe?g|webp)$/i.test(fileName)) {
    const extracted = await extractTextFromImageBuffer(buffer, fileName);
    return [
      {
        text: extracted.text,
        fileHash: extracted.fileHash,
        fileName,
        contentType: imageMime || "image/png",
        wordCount: extracted.wordCount,
      },
    ];
  }

  if (/\.docx$/i.test(fileName) || isZipDocxBuffer(buffer)) {
    const extracted = await extractTextFromDocxBuffer(buffer, fileName);
    const rawSegments = splitMultiResumeText(extracted.text).filter(
      (seg, idx, arr) =>
        !(
          arr.length > 1 &&
          idx === arr.length - 1 &&
          /^(?:suggested test coverage|table of contents|appendix|notes)\b/i.test(seg.trim()) &&
          !EMAIL_RE.test(seg)
        )
    );
    const contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (rawSegments.length <= 1) {
      return [
        {
          text: extracted.text,
          fileHash: extracted.fileHash,
          fileName,
          contentType,
          wordCount: extracted.wordCount,
        },
      ];
    }
    return rawSegments.slice(0, 25).map((seg, idx) => ({
      text: seg,
      fileHash: computeTextHash(seg),
      fileName: `${fileName} (Resume ${idx + 1}/${Math.min(rawSegments.length, 25)})`,
      contentType,
      wordCount: seg.split(/\s+/).length,
    }));
  }

  // PDF: split across pages by distinct candidate email headers, then split intra-page if needed
  const { pages, fileHash } = await extractPdfPageTexts(buffer, fileName);
  const pageGroups: string[] = [];
  let currentGroup: string[] = [];
  let activeEmail: string | null = null;

  for (let p = 0; p < pages.length; p += 1) {
    const pageText = pages[p];
    const topLines = pageText.split(/\r?\n/).slice(0, 8).join("\n");
    const topEmail = topLines.match(EMAIL_RE)?.[0]?.toLowerCase() || null;
    const firstLine = pageText.split(/\r?\n/)[0]?.trim() || "";
    const startsWithDivider = EXPLICIT_DIVIDER_RE.test(firstLine);
    const isAppendixPage = /^(?:suggested test coverage|table of contents|appendix|notes)\b/i.test(firstLine);

    if (p > 0 && isAppendixPage && !topEmail) {
      continue;
    }

    // Drop leading cover/title page if page 0 had no email and no resume sections, and page p starts a real resume
    if (
      p > 0 &&
      currentGroup.length === 1 &&
      !activeEmail &&
      topEmail &&
      !/\b(work experience|technical skills|education|professional summary)\b/i.test(currentGroup[0])
    ) {
      currentGroup = [pageText];
      activeEmail = topEmail;
      continue;
    }

    if (
      p > 0 &&
      currentGroup.length > 0 &&
      (startsWithDivider || (topEmail && activeEmail && topEmail !== activeEmail))
    ) {
      pageGroups.push(currentGroup.join("\n\n"));
      currentGroup = [pageText];
      activeEmail = topEmail;
    } else {
      currentGroup.push(pageText);
      if (!activeEmail) {
        activeEmail = pageText.match(EMAIL_RE)?.[0]?.toLowerCase() || null;
      }
    }
  }
  if (currentGroup.length > 0) {
    pageGroups.push(currentGroup.join("\n\n"));
  }

  const allSegments = pageGroups.flatMap((g) => splitMultiResumeText(g));
  if (allSegments.length <= 1) {
    const merged = allSegments[0] || pages.join("\n\n");
    return [
      {
        text: merged,
        fileHash,
        fileName,
        contentType: "application/pdf",
        wordCount: merged.split(/\s+/).length,
      },
    ];
  }

  return allSegments.slice(0, 25).map((seg, idx) => ({
    text: seg,
    fileHash: computeTextHash(seg),
    fileName: `${fileName} (Resume ${idx + 1}/${Math.min(allSegments.length, 25)})`,
    contentType: "application/pdf",
    wordCount: seg.split(/\s+/).length,
  }));
}
