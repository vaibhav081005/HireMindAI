import type {
  EducationItem,
  EvidencePoint,
  ExperienceItem,
  Job,
  ProjectItem,
  ScoreBreakdown,
} from "@/types/recruitment";
import { extractSkillsFromText, findSkillEvidenceLine } from "./skills-taxonomy";
import { scoreToTier } from "../utils";

export interface CandidateAnalysisOutput {
  fullName: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  currentRole: string | null;
  yearsExperience: number | null;
  headline: string;
  summary: string;
  skills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  bonusSkills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: string[];
  matchScore: number;
  scoreBreakdown: ScoreBreakdown;
  strengths: EvidencePoint[];
  concerns: EvidencePoint[];
  recommendationSummary: string;
  interviewQuestions: string[];
}

function cleanFileNameToName(fileName: string): string {
  const base = fileName
    .replace(/\.pdf$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b(resume|cv|final|updated|v\d+|\d{4}|pdf)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!base || base.length < 3) return "Candidate (Name Not Specified)";
  return base
    .split(" ")
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

const NON_NAME_LINE_RE =
  /@|http|www\.|\+?\d{7}|\b(resume|curriculum|vitae|summary|profile|objective|test pack|target role|purpose|technical skills|skills|work experience|experience|education|selected projects|projects|certifications|qualifications|achievements|references|languages|developer|engineer|designer|manager|analyst|architect|intern|fresher|graduate|consultant|specialist|trainee)\b/i;

function extractName(text: string, fileName: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 3 && l.length <= 60);

  for (const line of lines.slice(0, 7)) {
    if (NON_NAME_LINE_RE.test(line)) {
      continue;
    }
    const withoutIndex = line.replace(/^[\d•\-*▪◦●.\s):]+/, "").trim();
    const clean = withoutIndex.replace(/[^a-zA-Z\s.'-]/g, "").trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Z]/.test(w))) {
      return words.join(" ");
    }
  }

  // Fallback: derive from firstname.lastname@ email if present
  const emailMatch = text.match(/([a-zA-Z]+)[._]([a-zA-Z]+)@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch?.[1] && emailMatch?.[2] && emailMatch[1].length >= 2 && emailMatch[2].length >= 2) {
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
    return `${cap(emailMatch[1])} ${cap(emailMatch[2])}`;
  }

  return cleanFileNameToName(fileName);
}

function extractPhone(text: string): string | null {
  // Require 10-13 digits so year ranges like "2019-2022" are never mistaken for phone numbers
  const candidates = text.match(/\+?\(?\d[\d\s().-]{8,18}\d/g) || [];
  for (const raw of candidates) {
    const digits = raw.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) continue;
    if (/\b(19|20)\d{2}\s*[-\u2013\u2014]\s*(19|20)\d{2}\b/.test(raw)) continue;
    return raw.trim();
  }
  return null;
}

function extractYearsExperience(text: string, experienceSection: string): number | null {
  const explicit = text.match(
    /(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:professional\s+|industry\s+|relevant\s+|software\s+|hands-on\s+|work\s+)?experience/i
  );
  if (explicit?.[1]) {
    const val = parseFloat(explicit[1]);
    if (val >= 0 && val <= 40) return val;
  }

  // Fallback: infer only from date ranges inside the Experience section,
  // so education ranges (e.g. B.Tech 2015 - 2019) are never counted as work experience.
  if (!experienceSection.trim()) return null;
  const currentYear = new Date().getFullYear();
  const rangeRegex = /\b(20\d{2}|199\d)\s*(?:-|–|—|to)\s*(present|current|now|20\d{2})\b/gi;
  const years = new Set<number>();
  let match: RegExpExecArray | null;
  while ((match = rangeRegex.exec(experienceSection)) !== null) {
    const start = parseInt(match[1], 10);
    const end = /present|current|now/i.test(match[2])
      ? currentYear
      : parseInt(match[2], 10);
    if (start <= end && end <= currentYear + 1 && start >= 1990) {
      // Skip typical education 4-year block check if only one range exists
      for (let y = start; y < end; y += 1) years.add(y);
    }
  }

  if (years.size > 0 && years.size <= 35) {
    return years.size;
  }
  return null;
}

function splitSections(text: string): Record<string, string> {
  const sections: Record<string, string> = { header: "" };
  // Matches headings such as "EXPERIENCE", "Work History", "Education & Certifications", "Technical Skills:"
  const headingRegex =
    /^(?:professional |work |relevant |key |selected |personal |academic |technical |core |career )?(summary|profile|objective|about me|about|experience|employment|work history|employment history|skills|skill set|competencies|tech stack|projects|education|academics?|qualifications?|certifications?|licenses?|achievements?|awards?|internships?)(?:\s+(?:and|&)?\s*[a-z ]{0,25})?$/i;

  let current = "header";
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const cleanedHeading = line.replace(/[^a-zA-Z&\s]/g, "").replace(/\s+/g, " ").trim();
    const wordCount = cleanedHeading.split(" ").filter(Boolean).length;
    if (
      cleanedHeading.length >= 4 &&
      cleanedHeading.length <= 40 &&
      wordCount <= 5 &&
      line.length <= 45 &&
      headingRegex.test(cleanedHeading)
    ) {
      const key = cleanedHeading.toLowerCase();
      if (key.includes("experience") || key.includes("employment") || key.includes("work history") || key.includes("internship")) current = "experience";
      else if (key.includes("project")) current = "projects";
      else if (key.includes("educat") || key.includes("academic") || key.includes("qualification")) current = "education";
      else if (key.includes("skill") || key.includes("competenc") || key.includes("tech stack")) current = "skills";
      else if (key.includes("certif") || key.includes("licens")) current = "certifications";
      else if (key.includes("summary") || key.includes("profile") || key.includes("about") || key.includes("objective")) {
        current = "summary";
      } else {
        current = key;
      }
      sections[current] = sections[current] || "";
    } else {
      sections[current] = `${sections[current] || ""}\n${rawLine}`;
    }
  }
  return sections;
}

const BULLET_RE = /^[•\-*▪◦●–]\s*/;
const DATE_RANGE_RE =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:present|current|now|(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2})/i;

/**
 * Groups section lines into entries. PDF text rarely contains blank lines, so we start a new
 * entry at each non-bullet line that carries a date range (or a header line directly followed
 * by a date-only line), and attach following bullet lines as highlights.
 */
function groupIntoEntries(sectionText: string): string[][] {
  const lines = sectionText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const entries: string[][] = [];
  let current: string[] | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const isBullet = BULLET_RE.test(line);
    const hasDate = DATE_RANGE_RE.test(line);
    const nextIsDateOnly =
      !hasDate &&
      !isBullet &&
      lines[i + 1] !== undefined &&
      DATE_RANGE_RE.test(lines[i + 1]) &&
      lines[i + 1].replace(DATE_RANGE_RE, "").trim().length < 25;

    if (!isBullet && (hasDate || nextIsDateOnly)) {
      // If the previous entry is just a header line without a date yet, merge into it
      if (current && current.length === 1 && !DATE_RANGE_RE.test(current[0]) && hasDate && !BULLET_RE.test(current[0])) {
        current.push(line);
        continue;
      }
      current = [line];
      entries.push(current);
    } else if (current) {
      current.push(line);
    } else {
      current = [line];
      entries.push(current);
    }
  }
  return entries;
}

function parseExperience(sectionText: string, jobSkills: string[]): ExperienceItem[] {
  if (!sectionText.trim()) return [];
  const blocks = groupIntoEntries(sectionText).map((lines) => lines.join("\n"));

  const items: ExperienceItem[] = [];
  const jobSkillsLower = jobSkills.map((s) => s.toLowerCase());

  for (const block of blocks.slice(0, 6)) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    const first = lines[0];
    const durationMatch = block.match(DATE_RANGE_RE);

    const parts = first
      .replace(DATE_RANGE_RE, "")
      .split(/\s*(?:\||@| at |—|–| - |,)\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    const role = (parts[0] || first).replace(/\s*\d{4}.*$/, "").trim().slice(0, 70);
    const secondLineCompany =
      lines[1] && !BULLET_RE.test(lines[1])
        ? lines[1].replace(DATE_RANGE_RE, "").replace(/[|,–—-]+\s*$/, "").trim()
        : "";
    const company = (parts[1] || secondLineCompany || "Not specified").trim().slice(0, 60);
    const highlights = lines
      .slice(1)
      .filter((l) => l.length > 12 && BULLET_RE.test(l))
      .concat(lines.slice(1).filter((l) => l.length > 40 && !BULLET_RE.test(l)))
      .map((l) => l.replace(BULLET_RE, "").trim())
      .slice(0, 3);

    const blockLower = block.toLowerCase();
    const relevantToRole =
      jobSkillsLower.some((s) => blockLower.includes(s)) ||
      /engineer|developer|designer|manager|analyst|scientist|architect/i.test(role);

    items.push({
      role: role || "Role Not Specified",
      company: company === role ? "Not specified" : company,
      duration: durationMatch?.[0] || "Duration not specified",
      highlights,
      relevantToRole,
    });
  }

  return items;
}

function parseEducation(sectionText: string): EducationItem[] {
  if (!sectionText.trim()) return [];
  const lines = sectionText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 4);

  const items: EducationItem[] = [];
  for (let i = 0; i < lines.length && items.length < 4; i += 1) {
    const line = lines[i];
    if (/(b\.?tech|b\.?e\.?|b\.?s\.?|bachelor|m\.?tech|m\.?s\.?|master|mba|ph\.?d|diploma|university|institute|college|school)/i.test(line)) {
      const yearMatch = line.match(/\b(19|20)\d{2}\b/) || lines[i + 1]?.match(/\b(19|20)\d{2}\b/);
      const isDegree = /(b\.?tech|b\.?e\.?|b\.?s\.?|bachelor|m\.?tech|m\.?s\.?|master|mba|ph\.?d|diploma)/i.test(line);
      if (isDegree) {
        const nextLine =
          lines[i + 1] && !/(b\.?tech|bachelor|m\.?tech|master|mba)/i.test(lines[i + 1])
            ? lines[i + 1]
            : "Institution not specified";
        items.push({
          degree: line.replace(/^[•\-*]\s*/, "").slice(0, 90),
          institution: nextLine.replace(/^[•\-*]\s*/, "").slice(0, 80),
          year: yearMatch?.[0],
        });
      } else if (items.length === 0) {
        items.push({
          degree: "Degree not specified",
          institution: line.replace(/^[•\-*]\s*/, "").slice(0, 80),
          year: yearMatch?.[0],
        });
      }
    }
  }

  return items;
}

function parseProjects(sectionText: string): ProjectItem[] {
  if (!sectionText.trim()) return [];
  const lines = sectionText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // A project starts at each non-bullet line; following bullet / long lines are its description
  const groups: string[][] = [];
  for (const line of lines) {
    const isBullet = BULLET_RE.test(line);
    const isContinuation = !isBullet && groups.length > 0 && line.length > 90;
    if (!isBullet && !isContinuation) {
      groups.push([line]);
    } else if (groups.length > 0) {
      groups[groups.length - 1].push(line);
    } else {
      groups.push([line]);
    }
  }

  const items: ProjectItem[] = [];
  for (const groupLines of groups.slice(0, 5)) {
    const block = groupLines.join("\n");
    const header = groupLines[0].replace(BULLET_RE, "");
    const [rawName, ...rest] = header.split(/\s*[|:–—]\s*|\s+-\s+/);
    const name = (rawName || header).slice(0, 70).trim();
    const description = [rest.join(" "), ...groupLines.slice(1).map((l) => l.replace(BULLET_RE, ""))]
      .filter(Boolean)
      .join(" ")
      .slice(0, 220);
    const technologies = extractSkillsFromText(block).slice(0, 6);
    if (name.length >= 3) {
      items.push({
        name,
        description: description || "Details listed in resume.",
        technologies,
      });
    }
  }
  return items;
}

function extractCertifications(sectionText: string): string[] {
  if (!sectionText.trim()) return [];
  return sectionText
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
    .filter((l) => l.length >= 5 && l.length <= 100)
    .slice(0, 6);
}

export function analyzeCandidateHeuristic(
  sanitizedText: string,
  fileName: string,
  job: Job
): CandidateAnalysisOutput {
  const sections = splitSections(sanitizedText);
  const fullName = extractName(sanitizedText, fileName);

  const emailMatch = sanitizedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phone = extractPhone(sanitizedText);
  const locationLineMatch = sanitizedText.match(/(?:location|city|based in)\s*[:\-]\s*([^\n,|]{3,40})/i);

  const candidateSkills = extractSkillsFromText(sanitizedText);
  const candidateSkillsLower = new Set(candidateSkills.map((s) => s.toLowerCase()));

  const requiredSkills = job.requiredSkills.length > 0
    ? job.requiredSkills
    : extractSkillsFromText(job.rawJd);
  const preferredSkills = job.preferredSkills;

  const matchedSkills = requiredSkills.filter((s) => candidateSkillsLower.has(s.toLowerCase()));
  const missingSkills = requiredSkills.filter((s) => !candidateSkillsLower.has(s.toLowerCase()));
  const matchedPreferred = preferredSkills.filter((s) => candidateSkillsLower.has(s.toLowerCase()));
  const bonusSkills = candidateSkills.filter(
    (s) =>
      !requiredSkills.some((r) => r.toLowerCase() === s.toLowerCase()) &&
      (matchedPreferred.some((p) => p.toLowerCase() === s.toLowerCase()) ||
        candidateSkills.indexOf(s) < 12)
  ).slice(0, 8);

  const yearsExperience = extractYearsExperience(sanitizedText, sections.experience || "");
  const experience = parseExperience(sections.experience || "", requiredSkills);
  const education = parseEducation(sections.education || "");
  const projects = parseProjects(sections.projects || "");
  const certifications = extractCertifications(sections.certifications || "");

  // 1. Skills Score (35%)
  const reqRatio = requiredSkills.length > 0 ? matchedSkills.length / requiredSkills.length : 0.6;
  const prefBonus = preferredSkills.length > 0 ? (matchedPreferred.length / preferredSkills.length) * 12 : Math.min(8, bonusSkills.length * 1.5);
  const skillsScore = Math.round(Math.min(100, Math.max(15, reqRatio * 88 + prefBonus)));

  // 2. Experience Score (30%)
  const targetYears = job.minYearsExperience ?? 3;
  let expBase = 52;
  if (yearsExperience !== null) {
    if (yearsExperience >= targetYears) {
      expBase = Math.min(96, 80 + Math.min(16, (yearsExperience - targetYears) * 4));
    } else {
      expBase = Math.max(25, Math.round((yearsExperience / Math.max(1, targetYears)) * 78));
    }
  }
  const hasQuantifiedImpact = /\b\d+%|\$\d+|\d+x|\bmillion\b|\bthousand\b|\breduced\b|\bimproved\b|\bincreased\b|\bled\b/i.test(sanitizedText);
  const experienceScore = Math.round(
    Math.min(100, Math.max(18, expBase + (hasQuantifiedImpact ? 6 : 0) + (experience.length >= 2 ? 3 : 0)))
  );

  // 3. Projects & Technical Depth Score (20%)
  const projSkillMatches = projects.reduce((acc, p) => {
    const overlap = p.technologies.filter((t) =>
      requiredSkills.some((r) => r.toLowerCase() === t.toLowerCase())
    ).length;
    return acc + overlap;
  }, 0);
  const projectsScore = Math.round(
    Math.min(
      100,
      Math.max(
        25,
        (projects.length > 0
          ? 50 + Math.min(25, projects.length * 8) + Math.min(22, projSkillMatches * 6)
          : Math.round(30 + reqRatio * 48)) + (hasQuantifiedImpact ? 5 : 0)
      )
    )
  );

  // 4. Education & Domain Alignment Score (15%)
  const hasDegree = education.length > 0;
  const hasRelevantDegree = education.some((e) =>
    /computer|software|engineering|data|science|math|design|product|business|tech|b\.?s|m\.?s|b\.?tech|m\.?tech/i.test(
      e.degree
    )
  );
  const educationScore = Math.round(
    Math.min(
      100,
      (hasRelevantDegree ? 85 : hasDegree ? 72 : 55) +
        (certifications.length > 0 ? Math.min(12, certifications.length * 5) : 0)
    )
  );

  const weightedTotal = Math.round(
    skillsScore * 0.35 +
      experienceScore * 0.3 +
      projectsScore * 0.2 +
      educationScore * 0.15
  );
  const matchScore = Math.min(99, Math.max(10, weightedTotal));

  const scoreBreakdown: ScoreBreakdown = {
    skills: {
      score: skillsScore,
      weight: 0.35,
      rationale:
        requiredSkills.length > 0
          ? `Matched ${matchedSkills.length} of ${requiredSkills.length} core required skills (${matchedPreferred.length} preferred).`
          : `Detected ${candidateSkills.length} job-relevant skills in the resume.`,
    },
    experience: {
      score: experienceScore,
      weight: 0.3,
      rationale:
        yearsExperience !== null
          ? `~${yearsExperience} year${yearsExperience === 1 ? "" : "s"} identified vs ${targetYears}+ year target${hasQuantifiedImpact ? " with measurable impact metrics." : "."}`
          : `Total years of experience not explicitly stated; ${experience.length} role entr${experience.length === 1 ? "y" : "ies"} detected.`,
    },
    projects: {
      score: projectsScore,
      weight: 0.2,
      rationale:
        projects.length > 0
          ? `${projects.length} project${projects.length === 1 ? "" : "s"} parsed with ${projSkillMatches} overlapping role skill reference${projSkillMatches === 1 ? "" : "s"}.`
          : "No dedicated Projects section found; depth inferred from overall resume text.",
    },
    education: {
      score: educationScore,
      weight: 0.15,
      rationale: hasDegree
        ? `${education[0].degree}${certifications.length > 0 ? ` + ${certifications.length} certification(s).` : "."}`
        : "Education section not specified in the uploaded PDF.",
    },
  };

  // Evidence-grounded strengths
  const strengths: EvidencePoint[] = [];
  for (const skill of matchedSkills.slice(0, 4)) {
    const evidence = findSkillEvidenceLine(sanitizedText, skill);
    strengths.push({
      point: `Demonstrates required skill: ${skill}`,
      evidence: evidence || `Explicitly referenced "${skill}" in the resume text.`,
      category: "skills",
    });
  }
  if (yearsExperience !== null && yearsExperience >= targetYears) {
    strengths.push({
      point: `Meets or exceeds experience benchmark (~${yearsExperience} yrs)`,
      evidence:
        experience[0]
          ? `${experience[0].role} at ${experience[0].company} (${experience[0].duration})`
          : `Experience timeline spans approximately ${yearsExperience} years.`,
      category: "experience",
    });
  }
  if (hasQuantifiedImpact) {
    const impactLine = sanitizedText
      .split(/\r?\n/)
      .find((l) => /\b\d+%|\$\d+|\d+x\b/.test(l) && l.trim().length > 15 && l.trim().length < 180);
    if (impactLine) {
      strengths.push({
        point: "Includes measurable outcomes / impact",
        evidence: impactLine.trim(),
        category: "impact",
      });
    }
  }
  if (projects.length > 0) {
    strengths.push({
      point: `Documented project work (${projects.length} project${projects.length === 1 ? "" : "s"})`,
      evidence: `${projects[0].name}: ${projects[0].description.slice(0, 120)}`,
      category: "projects",
    });
  }

  // Evidence-grounded concerns / gaps
  const concerns: EvidencePoint[] = [];
  for (const skill of missingSkills.slice(0, 4)) {
    concerns.push({
      point: `Missing required skill: ${skill}`,
      evidence: `"${skill}" was not found in the extracted resume text. Verify during screening call.`,
      category: "gap",
    });
  }
  if (yearsExperience !== null && yearsExperience < targetYears) {
    concerns.push({
      point: `Experience below JD target (~${yearsExperience} yrs vs ${targetYears}+ yrs)`,
      evidence: `Extracted timeline indicates ~${yearsExperience} years of experience.`,
      category: "experience",
    });
  } else if (yearsExperience === null) {
    concerns.push({
      point: "Total years of experience not clearly specified",
      evidence: "Could not confirm exact career duration from resume text — confirm manually.",
      category: "verification",
    });
  }
  if (experience.length === 0) {
    concerns.push({
      point: "Structured work history not detected",
      evidence: "Check formatting or verify employment history directly in the original PDF.",
      category: "verification",
    });
  }
  if (!hasQuantifiedImpact) {
    concerns.push({
      point: "Limited quantified metrics or outcomes",
      evidence: "Resume lists responsibilities without explicit percentage, latency, revenue, or scale figures.",
      category: "impact",
    });
  }

  const tier = scoreToTier(matchScore);
  const currentRole = experience[0]?.role && experience[0].role !== "Role Not Specified"
    ? experience[0].role
    : null;
  const summaryLine = (sections.summary || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 20)
    .slice(0, 2)
    .join(" ")
    .slice(0, 240);

  const interviewQuestions: string[] = [
    matchedSkills[0]
      ? `Walk us through a production challenge you solved using ${matchedSkills[0]}. What tradeoffs did you make?`
      : `Which technical project best demonstrates your readiness for the ${job.title} role?`,
    missingSkills[0]
      ? `We did not see ${missingSkills[0]} listed on your resume. Have you used it or an equivalent tool recently?`
      : `How do you approach ramping up on unfamiliar parts of a stack or system architecture?`,
    `Can you share a measurable outcome from your most recent role that moved a key team or business metric?`,
  ];

  const recommendationSummary =
    tier === "strong_match"
      ? `Strong alignment with ${job.title}: covers ${matchedSkills.length}/${Math.max(1, requiredSkills.length)} core requirements with relevant experience evidence. Recommended for recruiter screen (human review required).`
      : tier === "promising"
        ? `Promising fit for ${job.title}: solid baseline match with ${missingSkills.length > 0 ? `gaps in ${missingSkills.slice(0, 2).join(", ")}` : "a few areas to validate"}. Recommended for hiring manager review.`
        : tier === "review"
          ? `Partial match for ${job.title}: shows transferable skills but missing key requirements (${missingSkills.slice(0, 3).join(", ") || "experience depth"}). Review manually for adjacent potential.`
          : `Low direct match against the ${job.title} requirements based on extracted text. Confirm if resume formatting omitted key details before archiving.`;

  return {
    fullName,
    email: emailMatch?.[0] || null,
    phone,
    location: locationLineMatch?.[1]?.trim() || null,
    currentRole,
    yearsExperience,
    headline: currentRole
      ? `${currentRole}${yearsExperience ? ` · ${yearsExperience} yrs` : ""}`
      : candidateSkills.length > 0
        ? `${candidateSkills.slice(0, 3).join(" · ")} Candidate`
        : "Candidate Profile",
    summary:
      summaryLine ||
      `Parsed via HireMind Local Heuristic Engine. Extracted ${candidateSkills.length} skills${yearsExperience !== null ? ` and ~${yearsExperience} years of experience` : ""}.`,
    skills: candidateSkills,
    matchedSkills,
    missingSkills,
    bonusSkills,
    experience,
    education,
    projects,
    certifications,
    matchScore,
    scoreBreakdown,
    strengths: strengths.slice(0, 6),
    concerns: concerns.slice(0, 5),
    recommendationSummary,
    interviewQuestions,
  };
}
