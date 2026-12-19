import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { parseJobDescription } from "@/lib/ai/jd-parser";
import { screenResumeAgainstJob } from "@/lib/ai/screen-candidate";
import {
  createJobRecord,
  loadAllData,
  saveBatchRecord,
  saveCandidateRecords,
  uploadPdfToStorage,
} from "@/lib/db/store";
import { extractResumeSegments } from "@/lib/pdf/extract";
import type { Candidate, EngineMode, Job, ScreeningBatch, UploadFileResult } from "@/types/recruitment";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BATCH_FILES = 25;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per resume

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData
      .getAll("files")
      .filter((item): item is File => item instanceof File && item.size >= 0);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please attach at least one PDF resume to analyze." },
        { status: 400 }
      );
    }

    if (files.length > MAX_BATCH_FILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_BATCH_FILES} resumes can be uploaded per batch.` },
        { status: 400 }
      );
    }

    const existingJobId = String(formData.get("jobId") || "").trim();
    const rawJd = String(formData.get("rawJd") || "").trim();
    const jobTitle = String(formData.get("jobTitle") || "").trim();
    const location = String(formData.get("location") || "").trim();
    const department = String(formData.get("department") || "").trim();
    const batchLabelInput = String(formData.get("batchLabel") || "").trim();

    const store = await loadAllData();
    let targetJob: Job | undefined;

    if (existingJobId && existingJobId !== "__new__") {
      targetJob = store.jobs.find((j) => j.id === existingJobId);
      if (!targetJob) {
        return NextResponse.json(
          { error: "Selected job requisition was not found." },
          { status: 404 }
        );
      }
    } else {
      if (rawJd.length < 30) {
        return NextResponse.json(
          { error: "Please select an existing role or paste a Job Description (at least 30 characters)." },
          { status: 400 }
        );
      }
      const parsed = parseJobDescription(rawJd, {
        title: jobTitle || undefined,
        location: location || undefined,
        department: department || undefined,
      });
      const now = new Date().toISOString();
      targetJob = {
        id: crypto.randomUUID(),
        title: parsed.title,
        department: parsed.department,
        location: parsed.location,
        employmentType: parsed.employmentType,
        seniority: parsed.seniority,
        rawJd,
        requiredSkills: parsed.requiredSkills,
        preferredSkills: parsed.preferredSkills,
        minYearsExperience: parsed.minYearsExperience,
        educationRequirement: parsed.educationRequirement,
        status: "active",
        isDemo: false,
        createdAt: now,
        updatedAt: now,
      };
      await createJobRecord(targetJob);
    }

    // Build duplicate lookup map for this job (file SHA-256 + normalized email/filename)
    const seenHashes = new Map<string, string>();
    for (const c of store.candidates) {
      if (c.jobId === targetJob.id) {
        seenHashes.set(c.fileHash, c.id);
      }
    }

    const batchId = crypto.randomUUID();
    const results: UploadFileResult[] = [];
    const pendingTasks: Array<{
      resultIndex: number;
      fileName: string;
      buffer: Buffer;
      uploadToStorage: boolean;
      fileHash: string;
      rawText: string;
      contentType: string;
    }> = [];
    let duplicateCount = 0;
    let errorCount = 0;

    // Phase 1: Validate, extract PDF/DOCX/image resume segments (supports multi-resume packets), and deduplicate
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const fileName = file.name || "resume.pdf";
      const isSupportedExtension = /\.(pdf|docx|png|jpe?g|webp)$/i.test(fileName);
      const isSupportedMime =
        !file.type ||
        file.type === "application/pdf" ||
        file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        file.type === "image/png" ||
        file.type === "image/jpeg" ||
        file.type === "image/webp" ||
        file.type === "application/octet-stream";

      if (!isSupportedExtension && !isSupportedMime) {
        errorCount += 1;
        results.push({
          fileName,
          status: "error",
          message: `Unsupported file type ("${file.type || "unknown"}"). Upload PDF, DOCX, or CV images (PNG, JPG, WEBP).`,
        });
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        errorCount += 1;
        results.push({
          fileName,
          status: "error",
          message: `"${fileName}" exceeds the 10 MB limit per file.`,
        });
        continue;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const segments = await extractResumeSegments(buffer, fileName);

        for (let s = 0; s < segments.length; s += 1) {
          const seg = segments[s];
          const existingId = seenHashes.get(seg.fileHash);
          if (existingId) {
            duplicateCount += 1;
            results.push({
              fileName: seg.fileName,
              status: "duplicate",
              message: "Identical resume content has already been screened for this role (skipped).",
              duplicateOfId: existingId,
            });
            continue;
          }

          const resultIndex = results.length;
          results.push({
            fileName: seg.fileName,
            status: "processed",
            message: "Queued for screening...",
          });

          // Reserve hash immediately so duplicates inside the same batch or packet are also caught
          seenHashes.set(seg.fileHash, `pending-${resultIndex}`);
          pendingTasks.push({
            resultIndex,
            fileName: seg.fileName,
            buffer,
            uploadToStorage: s === 0,
            fileHash: seg.fileHash,
            rawText: seg.text,
            contentType: seg.contentType,
          });
        }
      } catch (err) {
        errorCount += 1;
        results.push({
          fileName,
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : `Could not process "${fileName}".`,
        });
      }
    }

    // Phase 2: Screen valid unique resumes concurrently (max 5 in parallel for speed)
    const newCandidates: Candidate[] = [];
    let usedEngine: EngineMode = "local_heuristic";
    const CONCURRENCY = 5;

    for (let start = 0; start < pendingTasks.length; start += CONCURRENCY) {
      const chunk = pendingTasks.slice(start, start + CONCURRENCY);
      await Promise.all(
        chunk.map(async (task) => {
          try {
            const [storagePath, candidate] = await Promise.all([
              task.uploadToStorage
                ? uploadPdfToStorage(
                    task.buffer,
                    targetJob.id,
                    task.fileHash,
                    task.fileName,
                    task.contentType
                  )
                : Promise.resolve(null),
              screenResumeAgainstJob({
                job: targetJob,
                batchId,
                fileName: task.fileName,
                fileHash: task.fileHash,
                storagePath: null,
                rawText: task.rawText,
              }),
            ]);

            candidate.storagePath = storagePath;
            newCandidates.push(candidate);
            usedEngine = candidate.engineMode;

            results[task.resultIndex] = {
              fileName: task.fileName,
              status: "processed",
              message: `Screened as ${candidate.fullName} — ${candidate.matchScore}/100 match score.`,
              candidate,
            };
          } catch (err) {
            errorCount += 1;
            results[task.resultIndex] = {
              fileName: task.fileName,
              status: "error",
              message:
                err instanceof Error
                  ? err.message
                  : `Could not analyze "${task.fileName}".`,
            };
          }
        })
      );
    }

    const processedCount = newCandidates.length;
    const totalResumes = results.length;
    const batch: ScreeningBatch = {
      id: batchId,
      jobId: targetJob.id,
      label:
        batchLabelInput ||
        `${targetJob.title} — Batch (${new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })})`,
      totalFiles: totalResumes,
      processedCount,
      duplicateCount,
      errorCount,
      engineMode: usedEngine,
      createdAt: new Date().toISOString(),
    };
    // Insert batch before candidates so Postgres foreign key (candidates.batch_id) is satisfied
    await saveBatchRecord(batch);

    if (processedCount > 0) {
      await saveCandidateRecords(newCandidates);
    }

    return NextResponse.json({
      job: targetJob,
      batch,
      results,
      summary: {
        totalFiles: totalResumes,
        processedCount,
        duplicateCount,
        errorCount,
        engineMode: usedEngine,
      },
    });
  } catch (err) {
    console.error("[POST /api/screen]", err);
    return NextResponse.json(
      { error: "Batch screening failed due to a server error." },
      { status: 500 }
    );
  }
}
