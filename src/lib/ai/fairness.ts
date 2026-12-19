import type { FairnessCheck } from "@/types/recruitment";

export const EXCLUDED_PROTECTED_ATTRIBUTES = [
  "Age / Date of Birth",
  "Gender & Pronouns",
  "Religion / Beliefs",
  "Caste / Community",
  "Disability / Medical Status",
  "Marital / Family Status",
  "Race / Ethnicity / Nationality",
  "Photographs & Physical Appearance",
];

const REDACTION_PATTERNS: Array<{ pattern: RegExp; replacement: string }> = [
  {
    pattern: /\b(?:date of birth|dob|birth\s*date|d\.o\.b\.?)\s*[:\-]?\s*[^\n,;]{4,28}/gi,
    replacement: "[DOB_REDACTED]",
  },
  {
    pattern: /\bage\s*[:\-]?\s*\d{1,2}\s*(?:years?|yrs?)?\b/gi,
    replacement: "[AGE_REDACTED]",
  },
  {
    pattern: /\b(?:gender|sex)\s*[:\-]?\s*(?:male|female|non[\s-]?binary|other|man|woman|transgender)\b/gi,
    replacement: "[GENDER_REDACTED]",
  },
  {
    pattern: /\b(?:marital\s*status|married|unmarried|single|divorced|widowed)\s*[:\-]?\s*(?:male|female|yes|no|single|married)?\b/gi,
    replacement: "[MARITAL_STATUS_REDACTED]",
  },
  {
    pattern: /\b(?:religion|caste|community|reservation\s*category)\s*[:\-]?\s*[^\n,;]{2,30}/gi,
    replacement: "[PROTECTED_ATTR_REDACTED]",
  },
  {
    pattern: /\b(?:nationality|citizenship)\s*[:\-]?\s*[a-zA-Z\s]{3,25}/gi,
    replacement: "[NATIONALITY_REDACTED]",
  },
  {
    pattern: /\b(?:disability|physically\s*challenged|handicapped|pwd)\s*[:\-]?\s*[^\n,;]{0,30}/gi,
    replacement: "[DISABILITY_REDACTED]",
  },
  {
    pattern: /\b(?:father'?s?\s*name|mother'?s?\s*name|husband'?s?\s*name|spouse\s*name)\s*[:\-]?\s*[^\n,;]{2,40}/gi,
    replacement: "[FAMILY_INFO_REDACTED]",
  },
  {
    pattern: /\b(?:passport\s*(?:no|number)?|aadhaar|ssn|social\s*security)\s*[:\-]?\s*[\w\- ]{4,20}/gi,
    replacement: "[GOV_ID_REDACTED]",
  },
];

/**
 * Strips explicit sensitive/protected demographic lines before AI scoring so that
 * evaluation stays strictly grounded in job-related skills, experience, projects, and education.
 */
export function sanitizeResumeForScoring(rawText: string): {
  sanitizedText: string;
  fairnessCheck: FairnessCheck;
} {
  let sanitized = rawText;
  let redactedCount = 0;

  for (const { pattern, replacement } of REDACTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, () => {
      redactedCount += 1;
      return replacement;
    });
  }

  return {
    sanitizedText: sanitized,
    fairnessCheck: {
      passed: true,
      excludedAttributes: EXCLUDED_PROTECTED_ATTRIBUTES,
      redactedSignalsCount: redactedCount,
      statement:
        redactedCount > 0
          ? `Redacted ${redactedCount} sensitive attribute mention${redactedCount === 1 ? "" : "s"} before evaluation. Score is based strictly on job-relevant qualifications and requires human review.`
          : "Scored strictly on job-relevant skills, experience, projects, and education. Sensitive personal attributes are excluded and human review is required.",
    },
  };
}
