import { extractSkillsFromText } from "./skills-taxonomy";

export interface ParsedJobRequirements {
  title: string;
  department: string;
  location: string;
  employmentType: string;
  seniority: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minYearsExperience: number | null;
  educationRequirement: string | null;
}

export function parseJobDescription(
  rawJd: string,
  overrides?: {
    title?: string;
    department?: string;
    location?: string;
    employmentType?: string;
  }
): ParsedJobRequirements {
  const lines = rawJd
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Extract title
  let title = overrides?.title?.trim() || "";
  if (!title) {
    const labeled = rawJd.match(/(?:job\s*title|role|position)\s*[:\-]\s*([^\n]{3,80})/i);
    if (labeled?.[1]) {
      title = labeled[1].trim();
    } else if (lines[0] && lines[0].length <= 80) {
      title = lines[0].replace(/^(?:#+|\*+)\s*/, "").trim();
    } else {
      title = "Open Position";
    }
  }

  // Split required vs nice-to-have / preferred sections if present
  const niceToHaveMatch = rawJd.search(
    /(?:nice\s*to\s*have|preferred|bonus|plus\s*points|good\s*to\s*have)/i
  );
  const coreSection = niceToHaveMatch > 0 ? rawJd.slice(0, niceToHaveMatch) : rawJd;
  const preferredSection = niceToHaveMatch > 0 ? rawJd.slice(niceToHaveMatch) : "";

  const coreSkills = extractSkillsFromText(coreSection);
  const preferredRaw = extractSkillsFromText(preferredSection);
  const preferredSkills = preferredRaw.filter((s) => !coreSkills.includes(s));

  // Minimum years of experience
  let minYearsExperience: number | null = null;
  const yearsPatterns = [
    /(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2})?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:relevant\s+|professional\s+|hands-on\s+|industry\s+)?experience/i,
    /minimum\s+(?:of\s+)?(\d{1,2})\s*(?:years?|yrs?)/i,
    /at\s+least\s+(\d{1,2})\s*(?:years?|yrs?)/i,
  ];
  for (const pat of yearsPatterns) {
    const m = rawJd.match(pat);
    if (m?.[1]) {
      minYearsExperience = Math.min(20, Math.max(0, Number(m[1])));
      break;
    }
  }

  // Education requirement
  let educationRequirement: string | null = null;
  const eduMatch = rawJd.match(
    /\b(bachelor'?s?(?:\s+degree)?|b\.?tech|b\.e\.?|b\.s\.?|master'?s?(?:\s+degree)?|m\.?tech|m\.s\.?|mba|ph\.?d\.?|degree\s+in\s+[a-zA-Z\s&]+)\b/i
  );
  if (eduMatch?.[0]) {
    educationRequirement = eduMatch[0].trim();
  }

  // Seniority inference
  const combined = `${title} ${rawJd}`.toLowerCase();
  let seniority = "Mid-Level";
  if (/\b(principal|staff|distinguished|architect|vp|director|head of)\b/.test(combined)) {
    seniority = "Staff / Leadership";
  } else if (/\b(senior|sr\.?|lead)\b/.test(combined) || (minYearsExperience ?? 0) >= 5) {
    seniority = "Senior";
  } else if (/\b(intern|internship|fresher|entry[\s-]level|junior|jr\.?|graduate)\b/.test(combined) || (minYearsExperience !== null && minYearsExperience <= 1)) {
    seniority = "Junior / Entry";
  }

  // Location inference
  let location = overrides?.location?.trim() || "";
  if (!location) {
    const locMatch = rawJd.match(/location\s*[:\-]\s*([^\n]{2,60})/i);
    if (locMatch?.[1]) {
      location = locMatch[1].trim();
    } else if (/\bremote\b/i.test(rawJd) && /\bhybrid\b/i.test(rawJd)) {
      location = "Hybrid / Remote";
    } else if (/\bremote\b/i.test(rawJd)) {
      location = "Remote";
    } else if (/\bhybrid\b/i.test(rawJd)) {
      location = "Hybrid";
    } else {
      location = "Not specified";
    }
  }

  // Employment type inference
  let employmentType = overrides?.employmentType?.trim() || "";
  if (!employmentType) {
    if (/\binternship\b/i.test(rawJd)) employmentType = "Internship";
    else if (/\bcontract|freelance\b/i.test(rawJd)) employmentType = "Contract";
    else if (/\bpart[\s-]time\b/i.test(rawJd)) employmentType = "Part-time";
    else employmentType = "Full-time";
  }

  // Department inference
  let department = overrides?.department?.trim() || "";
  if (!department) {
    if (/\b(designer|design|ux|ui|figma)\b/i.test(title)) department = "Design";
    else if (/\b(data|ml|ai|machine learning|analytics|scientist)\b/i.test(title)) department = "Data & AI";
    else if (/\b(product manager|product owner|pm)\b/i.test(title)) department = "Product";
    else if (/\b(marketing|growth|seo|content)\b/i.test(title)) department = "Marketing";
    else if (/\b(sales|account|bd)\b/i.test(title)) department = "Sales";
    else if (/\b(hr|recruit|people|talent)\b/i.test(title)) department = "People & Talent";
    else department = "Engineering";
  }

  return {
    title,
    department,
    location,
    employmentType,
    seniority,
    requiredSkills: coreSkills.length > 0 ? coreSkills : extractSkillsFromText(rawJd),
    preferredSkills,
    minYearsExperience,
    educationRequirement,
  };
}
