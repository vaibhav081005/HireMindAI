import type { PlatformRecommendation } from "@/types/recruitment";

export type PlatformGroup =
  | "India Job Portals"
  | "International Platforms"
  | "IT & Developer"
  | "Internship & Fresher";

export interface CatalogPlatform {
  platform: string;
  group: PlatformGroup;
  category: PlatformRecommendation["category"];
  estimatedReach: string;
  postingTip: string;
  baseScore: number;
  tags: Array<"india" | "intl" | "tech" | "fresher" | "remote" | "senior" | "startup">;
}

export const PLATFORM_CATALOG: CatalogPlatform[] = [
  // 1. Popular job portals in India (20)
  {
    platform: "Naukri.com",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Very High · India Region",
    postingTip: "Tag exact notice-period flexibility and primary tech stack keywords to surface faster.",
    baseScore: 86,
    tags: ["india", "tech"],
  },
  {
    platform: "Indeed India",
    group: "India Job Portals",
    category: "Job Board",
    estimatedReach: "Very High · Active India Seekers",
    postingTip: "Put clear compensation range and city/hybrid policy in the first 3 lines.",
    baseScore: 85,
    tags: ["india", "fresher"],
  },
  {
    platform: "Foundit",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "High · India & APAC",
    postingTip: "Use standardized role titles and Boolean skill tags for Monster/Foundit search.",
    baseScore: 78,
    tags: ["india", "tech"],
  },
  {
    platform: "TimesJobs",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "High · India Metro Cities",
    postingTip: "Specify years of experience and industry domain clearly for recruiter filters.",
    baseScore: 74,
    tags: ["india"],
  },
  {
    platform: "Shine.com",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "High · Pan-India",
    postingTip: "Highlight functional skills and location flexibility to boost apply rate.",
    baseScore: 72,
    tags: ["india"],
  },
  {
    platform: "Apna",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Very High · Tier 1–3 India",
    postingTip: "Keep job requirements concise and list shift/location details upfront.",
    baseScore: 70,
    tags: ["india", "fresher"],
  },
  {
    platform: "WorkIndia",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "High · India Local Hiring",
    postingTip: "Include clear salary bracket and interview location or call hours.",
    baseScore: 68,
    tags: ["india", "fresher"],
  },
  {
    platform: "Freshersworld",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "High · India Graduates",
    postingTip: "List eligible graduation years, degrees, and campus/off-campus drive details.",
    baseScore: 73,
    tags: ["india", "fresher"],
  },
  {
    platform: "Internshala",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Very High · Students & Freshers",
    postingTip: "State stipend/CTC, duration, and 2–3 screening assignment questions.",
    baseScore: 77,
    tags: ["india", "fresher", "startup"],
  },
  {
    platform: "Cutshort",
    group: "India Job Portals",
    category: "Startup & Tech",
    estimatedReach: "Targeted · India Tech & Product",
    postingTip: "Highlight product stage, tech stack, and fast interview turnaround.",
    baseScore: 84,
    tags: ["india", "tech", "startup"],
  },
  {
    platform: "Instahyre",
    group: "India Job Portals",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Curated India Tech",
    postingTip: "Include exact salary band and engineering team size to attract top matches.",
    baseScore: 84,
    tags: ["india", "tech", "senior", "startup"],
  },
  {
    platform: "iimjobs",
    group: "India Job Portals",
    category: "Niche Community",
    estimatedReach: "Targeted · India Leadership & MBA",
    postingTip: "Emphasize business impact, P&L/team ownership, and leadership scope.",
    baseScore: 74,
    tags: ["india", "senior"],
  },
  {
    platform: "Hirist",
    group: "India Job Portals",
    category: "Startup & Tech",
    estimatedReach: "Targeted · India Software & Data",
    postingTip: "Tag primary programming languages and frameworks for developer-only feeds.",
    baseScore: 82,
    tags: ["india", "tech"],
  },
  {
    platform: "Wellfound",
    group: "India Job Portals",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Startup & Builder Talent",
    postingTip: "Highlight engineering autonomy, equity band, and product stage explicitly.",
    baseScore: 86,
    tags: ["india", "intl", "tech", "startup", "remote"],
  },
  {
    platform: "Shiksha Jobs",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Medium · Campus & Entry India",
    postingTip: "Mention degree requirements and structured onboarding/training support.",
    baseScore: 66,
    tags: ["india", "fresher"],
  },
  {
    platform: "Job Hai",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "High · India Operations & Support",
    postingTip: "Use simple role titles and clear city/locality tags.",
    baseScore: 65,
    tags: ["india"],
  },
  {
    platform: "QuikrJobs",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Medium · Pan-India",
    postingTip: "Include direct application instructions and location details.",
    baseScore: 64,
    tags: ["india"],
  },
  {
    platform: "PlacementIndia",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Medium · India Corporates",
    postingTip: "List industry vertical, experience range, and functional area.",
    baseScore: 65,
    tags: ["india"],
  },
  {
    platform: "Careesma",
    group: "India Job Portals",
    category: "Regional Portal",
    estimatedReach: "Medium · India Job Seekers",
    postingTip: "Keep job summary scannable with bulleted must-have skills.",
    baseScore: 63,
    tags: ["india"],
  },
  {
    platform: "Jobrapido",
    group: "India Job Portals",
    category: "Job Board",
    estimatedReach: "High · Aggregator Network",
    postingTip: "Optimize job title keywords so aggregator alerts match active seekers.",
    baseScore: 66,
    tags: ["india", "intl"],
  },

  // 2. International job posting platforms (20)
  {
    platform: "LinkedIn Jobs",
    group: "International Platforms",
    category: "Professional Network",
    estimatedReach: "High · Global & Passive Talent",
    postingTip: "Include 3–5 exact skill tags and turn on a screening question for core experience.",
    baseScore: 93,
    tags: ["intl", "india", "tech", "senior"],
  },
  {
    platform: "Glassdoor",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "High · Brand-Aware Candidates",
    postingTip: "Pair your posting with an updated company profile and transparent interview stages.",
    baseScore: 79,
    tags: ["intl", "india", "senior"],
  },
  {
    platform: "Monster",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "High · North America & Europe",
    postingTip: "Use standard industry job titles for maximum resume-database matching.",
    baseScore: 74,
    tags: ["intl"],
  },
  {
    platform: "CareerBuilder",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "High · US & Global",
    postingTip: "Specify required certifications and work authorization clarity upfront.",
    baseScore: 72,
    tags: ["intl"],
  },
  {
    platform: "ZipRecruiter",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "Very High · US & UK",
    postingTip: "Enable 1-click apply and set clear must-have screening questions.",
    baseScore: 78,
    tags: ["intl"],
  },
  {
    platform: "SimplyHired",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "High · Global Aggregator",
    postingTip: "Include salary estimates to appear in compensation-filtered searches.",
    baseScore: 73,
    tags: ["intl"],
  },
  {
    platform: "Dice",
    group: "International Platforms",
    category: "Startup & Tech",
    estimatedReach: "Targeted · US Tech & Engineering",
    postingTip: "List exact tech stack versions, cloud providers, and contract/FTE status.",
    baseScore: 80,
    tags: ["intl", "tech", "senior"],
  },
  {
    platform: "FlexJobs",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "Targeted · Vetted Remote Talent",
    postingTip: "Clearly state timezone overlap requirements and remote work policy.",
    baseScore: 77,
    tags: ["intl", "remote"],
  },
  {
    platform: "Jooble",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "Very High · 60+ Countries",
    postingTip: "Keep location and remote tags clean for international feed indexing.",
    baseScore: 71,
    tags: ["intl"],
  },
  {
    platform: "Google for Jobs",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "Very High · Global Search",
    postingTip: "Use structured JobPosting schema markup (title, location, salary, datePosted).",
    baseScore: 85,
    tags: ["intl", "india", "tech"],
  },
  {
    platform: "Snagajob",
    group: "International Platforms",
    category: "Job Board",
    estimatedReach: "High · Hourly & Shift Roles",
    postingTip: "Highlight schedule flexibility, hourly pay, and quick onboarding.",
    baseScore: 62,
    tags: ["intl"],
  },
  {
    platform: "The Muse",
    group: "International Platforms",
    category: "Professional Network",
    estimatedReach: "Medium · Culture-First Talent",
    postingTip: "Showcase team culture, growth paths, and mission alongside role duties.",
    baseScore: 73,
    tags: ["intl", "startup"],
  },
  {
    platform: "Ladders",
    group: "International Platforms",
    category: "Niche Community",
    estimatedReach: "Targeted · Senior & Executive ($100k+)",
    postingTip: "Include compensation band and strategic leadership scope.",
    baseScore: 72,
    tags: ["intl", "senior"],
  },
  {
    platform: "Reed",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "Very High · UK Market",
    postingTip: "Specify GBP salary range and UK hybrid/remote eligibility.",
    baseScore: 70,
    tags: ["intl"],
  },
  {
    platform: "Totaljobs",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "High · UK Professionals",
    postingTip: "Use UK-standard role titles and list benefits clearly.",
    baseScore: 69,
    tags: ["intl"],
  },
  {
    platform: "CV-Library",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "High · UK Resume Database",
    postingTip: "Include core technical keywords in the first paragraph for CV alerts.",
    baseScore: 68,
    tags: ["intl"],
  },
  {
    platform: "SEEK",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "Very High · Australia & NZ",
    postingTip: "Add 3 bullet highlights at the top of the ad for SEEK mobile cards.",
    baseScore: 71,
    tags: ["intl"],
  },
  {
    platform: "GulfTalent",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "High · Middle East Professionals",
    postingTip: "State visa sponsorship and relocation package details clearly.",
    baseScore: 68,
    tags: ["intl"],
  },
  {
    platform: "Bayt",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "Very High · MENA Region",
    postingTip: "Include language requirements and regional office location.",
    baseScore: 67,
    tags: ["intl"],
  },
  {
    platform: "NaukriGulf",
    group: "International Platforms",
    category: "Regional Portal",
    estimatedReach: "High · Gulf & Expats",
    postingTip: "Specify years of regional or international experience required.",
    baseScore: 69,
    tags: ["intl", "india"],
  },

  // 3. IT and software developer job platforms (12 unique new + Wellfound/Dice above)
  {
    platform: "GitHub Jobs",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Open-Source Engineers",
    postingTip: "Link to your engineering blog or open-source repositories.",
    baseScore: 81,
    tags: ["tech", "remote", "intl"],
  },
  {
    platform: "Stack Overflow Jobs",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Software Developers",
    postingTip: "Describe architecture challenges and engineering culture honestly.",
    baseScore: 82,
    tags: ["tech", "intl"],
  },
  {
    platform: "HackerRank Jobs",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Skill-Verified Coders",
    postingTip: "Pair the listing with a short practical coding assessment.",
    baseScore: 83,
    tags: ["tech", "fresher", "india", "intl"],
  },
  {
    platform: "Hired",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Curated · Vetted Software Engineers",
    postingTip: "Be ready to send interview invites with transparent salary ranges.",
    baseScore: 80,
    tags: ["tech", "senior", "intl"],
  },
  {
    platform: "Turing",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Global · Remote Vetted Developers",
    postingTip: "Specify timezone overlap and required system-design seniority.",
    baseScore: 79,
    tags: ["tech", "remote", "intl"],
  },
  {
    platform: "Arc.dev",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Global · Senior Remote Engineers",
    postingTip: "Highlight async culture and long-term product roadmap.",
    baseScore: 80,
    tags: ["tech", "remote", "senior", "intl"],
  },
  {
    platform: "Remote OK",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "High · Global Remote Tech",
    postingTip: "Tag exact stack and whether the role is worldwide or region-locked.",
    baseScore: 81,
    tags: ["tech", "remote", "intl"],
  },
  {
    platform: "We Work Remotely",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "High · Remote Product & Dev",
    postingTip: "Explain async communication norms and compensation clearly.",
    baseScore: 80,
    tags: ["tech", "remote", "intl"],
  },
  {
    platform: "Remote.co",
    group: "IT & Developer",
    category: "Job Board",
    estimatedReach: "Targeted · Remote Professionals",
    postingTip: "Highlight remote benefits and home-office stipends.",
    baseScore: 75,
    tags: ["tech", "remote", "intl"],
  },
  {
    platform: "Built In",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Tech Hubs & Startups",
    postingTip: "Feature engineering team stories and tech-stack badges.",
    baseScore: 78,
    tags: ["tech", "startup", "intl"],
  },
  {
    platform: "Landing.jobs",
    group: "IT & Developer",
    category: "Regional Portal",
    estimatedReach: "Targeted · European Tech Talent",
    postingTip: "Include relocation or remote-EU contract details.",
    baseScore: 74,
    tags: ["tech", "remote", "intl"],
  },
  {
    platform: "No Fluff Jobs",
    group: "IT & Developer",
    category: "Startup & Tech",
    estimatedReach: "Targeted · Central/Eastern Europe IT",
    postingTip: "Mandatory salary range + exact tech stack percentages perform best.",
    baseScore: 75,
    tags: ["tech", "intl"],
  },

  // 4. Internship and fresher job platforms (7 unique new + Internshala above)
  {
    platform: "LetsIntern",
    group: "Internship & Fresher",
    category: "Niche Community",
    estimatedReach: "Targeted · India College Students",
    postingTip: "Outline mentorship structure and pre-placement offer (PPO) potential.",
    baseScore: 72,
    tags: ["fresher", "india"],
  },
  {
    platform: "Unstop",
    group: "Internship & Fresher",
    category: "Niche Community",
    estimatedReach: "Very High · Campus & Hackathons",
    postingTip: "Run a mini coding/case challenge to spot top problem-solvers.",
    baseScore: 80,
    tags: ["fresher", "tech", "india"],
  },
  {
    platform: "Handshake",
    group: "Internship & Fresher",
    category: "Professional Network",
    estimatedReach: "Very High · University Graduates",
    postingTip: "Target specific computer science & engineering university networks.",
    baseScore: 79,
    tags: ["fresher", "intl"],
  },
  {
    platform: "Parker Dewey",
    group: "Internship & Fresher",
    category: "Niche Community",
    estimatedReach: "Targeted · Micro-Internships",
    postingTip: "Scope a 10–40 hour paid starter project to evaluate candidates.",
    baseScore: 71,
    tags: ["fresher", "intl", "remote"],
  },
  {
    platform: "WayUp",
    group: "Internship & Fresher",
    category: "Niche Community",
    estimatedReach: "High · Early-Career US Talent",
    postingTip: "Highlight diversity, training programs, and entry-level career paths.",
    baseScore: 73,
    tags: ["fresher", "intl"],
  },
  {
    platform: "Chegg Internships",
    group: "Internship & Fresher",
    category: "Job Board",
    estimatedReach: "High · College Interns",
    postingTip: "State academic credit compatibility, stipend, and weekly hours.",
    baseScore: 72,
    tags: ["fresher", "intl"],
  },
  {
    platform: "Forage",
    group: "Internship & Fresher",
    category: "Niche Community",
    estimatedReach: "Targeted · Job-Simulation Graduates",
    postingTip: "Use virtual job simulations to engage motivated entry-level applicants.",
    baseScore: 74,
    tags: ["fresher", "intl", "tech"],
  },
];

export interface ScoredCatalogPlatform extends PlatformRecommendation {
  group: PlatformGroup;
}

export function scoreAllCatalogPlatforms(params: {
  title: string;
  department: string;
  seniority: string;
  location: string;
  rawJd: string;
}): ScoredCatalogPlatform[] {
  const combined = `${params.title} ${params.department} ${params.location} ${params.rawJd}`.toLowerCase();
  const isTech = /\b(engineer|developer|devops|cloud|backend|frontend|full[\s-]?stack|software|sre|mobile|python|java|react|data|ml|ai|qa|automation)\b/.test(
    combined
  );
  const isFresher =
    /\b(intern|internship|fresher|entry[\s-]?level|graduate|junior|trainee|0-1|0–2)\b/.test(
      combined
    ) || params.seniority.toLowerCase().includes("junior");
  const isIndia =
    /\b(india|bangalore|bengaluru|hyderabad|pune|mumbai|delhi|noida|gurugram|gurgaon|chennai|kolkata|kochi|inr)\b/.test(
      combined
    ) || /₹/.test(combined);
  const isRemote = /\b(remote|work from home|wfh|anywhere)\b/.test(combined);
  const isSenior =
    /\b(senior|staff|principal|lead|architect|manager|director)\b/.test(combined) ||
    params.seniority.toLowerCase().includes("senior") ||
    params.seniority.toLowerCase().includes("staff");

  return PLATFORM_CATALOG.map((item) => {
    let score = item.baseScore;
    if (isTech && item.tags.includes("tech")) score += 7;
    if (isFresher && item.tags.includes("fresher")) score += 12;
    if (!isFresher && item.group === "Internship & Fresher") score -= 18;
    if (isIndia && item.tags.includes("india")) score += 8;
    if (isRemote && item.tags.includes("remote")) score += 7;
    if (isSenior && item.tags.includes("senior")) score += 6;
    if (isSenior && item.tags.includes("fresher")) score -= 15;

    const fitScore = Math.max(35, Math.min(98, score));
    const priority: PlatformRecommendation["priority"] =
      fitScore >= 86 ? "Must Post" : fitScore >= 74 ? "Recommended" : "Optional";

    const reasons: string[] = [];
    if (item.tags.includes("tech") && isTech) reasons.push("strong technical talent pool");
    if (item.tags.includes("india") && isIndia) reasons.push("high India candidate reach");
    if (item.tags.includes("fresher") && isFresher) reasons.push("tailored for freshers/interns");
    if (item.tags.includes("remote") && isRemote) reasons.push("optimized for remote hiring");
    if (item.tags.includes("senior") && isSenior) reasons.push("strong senior-level signal");

    const reason =
      reasons.length > 0
        ? `Strong fit for ${params.title} (${reasons.join(", ")}).`
        : `${item.group} channel suitable for expanding ${params.title} applicant reach.`;

    return {
      platform: item.platform,
      group: item.group,
      category: item.category,
      fitScore,
      priority,
      reason,
      estimatedReach: item.estimatedReach,
      postingTip: item.postingTip,
    };
  }).sort((a, b) => b.fitScore - a.fitScore);
}
