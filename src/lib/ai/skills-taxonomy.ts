export interface SkillDefinition {
  canonical: string;
  aliases: string[];
  category:
    | "frontend"
    | "backend"
    | "data"
    | "cloud"
    | "ai"
    | "mobile"
    | "design"
    | "product"
    | "testing"
    | "database"
    | "security"
    | "business";
}

export const SKILL_TAXONOMY: SkillDefinition[] = [
  // Frontend
  { canonical: "TypeScript", aliases: ["typescript", "ts"], category: "frontend" },
  { canonical: "JavaScript", aliases: ["javascript", "js", "es6", "ecmascript"], category: "frontend" },
  { canonical: "React", aliases: ["react", "react.js", "reactjs"], category: "frontend" },
  { canonical: "Next.js", aliases: ["next.js", "nextjs", "next js"], category: "frontend" },
  { canonical: "Vue.js", aliases: ["vue", "vue.js", "vuejs"], category: "frontend" },
  { canonical: "Angular", aliases: ["angular", "angularjs"], category: "frontend" },
  { canonical: "Svelte", aliases: ["svelte", "sveltekit"], category: "frontend" },
  { canonical: "HTML5", aliases: ["html", "html5"], category: "frontend" },
  { canonical: "CSS3", aliases: ["css", "css3", "scss", "sass"], category: "frontend" },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"], category: "frontend" },
  { canonical: "Redux", aliases: ["redux", "redux toolkit"], category: "frontend" },
  { canonical: "GraphQL", aliases: ["graphql", "apollo"], category: "frontend" },
  { canonical: "Webpack", aliases: ["webpack", "vite"], category: "frontend" },
  { canonical: "Storybook", aliases: ["storybook"], category: "frontend" },
  { canonical: "Accessibility (WCAG)", aliases: ["wcag", "a11y", "accessibility"], category: "frontend" },

  // Backend
  { canonical: "Node.js", aliases: ["node.js", "nodejs", "node js"], category: "backend" },
  { canonical: "Express.js", aliases: ["express.js", "expressjs", "express js"], category: "backend" },
  { canonical: "NestJS", aliases: ["nestjs", "nest.js"], category: "backend" },
  { canonical: "Python", aliases: ["python", "python3"], category: "backend" },
  { canonical: "FastAPI", aliases: ["fastapi"], category: "backend" },
  { canonical: "Django", aliases: ["django"], category: "backend" },
  { canonical: "Flask", aliases: ["flask"], category: "backend" },
  { canonical: "Java", aliases: ["java", "core java"], category: "backend" },
  { canonical: "Spring Boot", aliases: ["spring boot", "springboot", "spring framework", "spring mvc"], category: "backend" },
  { canonical: "Go", aliases: ["golang", "go lang", "go (golang)"], category: "backend" },
  { canonical: "Rust", aliases: ["rust", "rustlang"], category: "backend" },
  { canonical: "C#", aliases: ["c#", "csharp", ".net", "asp.net"], category: "backend" },
  { canonical: "PHP", aliases: ["php", "laravel"], category: "backend" },
  { canonical: "Ruby on Rails", aliases: ["ruby on rails", "rails", "ror"], category: "backend" },
  { canonical: "REST APIs", aliases: ["rest api", "rest apis", "restful", "openapi", "swagger"], category: "backend" },
  { canonical: "Microservices", aliases: ["microservices", "micro-services", "distributed systems"], category: "backend" },
  { canonical: "gRPC", aliases: ["grpc", "protobuf"], category: "backend" },
  { canonical: "WebSockets", aliases: ["websocket", "websockets", "socket.io"], category: "backend" },

  // Databases
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"], category: "database" },
  { canonical: "MySQL", aliases: ["mysql", "mariadb"], category: "database" },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"], category: "database" },
  { canonical: "Redis", aliases: ["redis"], category: "database" },
  { canonical: "Supabase", aliases: ["supabase"], category: "database" },
  { canonical: "Firebase", aliases: ["firebase", "firestore"], category: "database" },
  { canonical: "Elasticsearch", aliases: ["elasticsearch", "elastic search", "opensearch"], category: "database" },
  { canonical: "Prisma", aliases: ["prisma"], category: "database" },
  { canonical: "SQL", aliases: ["sql", "t-sql", "pl/sql"], category: "database" },
  { canonical: "DynamoDB", aliases: ["dynamodb"], category: "database" },
  { canonical: "Snowflake", aliases: ["snowflake"], category: "database" },
  { canonical: "BigQuery", aliases: ["bigquery", "big query"], category: "database" },
  { canonical: "Vector Databases", aliases: ["pinecone", "qdrant", "weaviate", "pgvector", "chroma", "vector db", "vector database"], category: "database" },

  // Cloud & DevOps
  { canonical: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "ecs", "eks"], category: "cloud" },
  { canonical: "Azure", aliases: ["azure", "microsoft azure"], category: "cloud" },
  { canonical: "GCP", aliases: ["gcp", "google cloud", "google cloud platform"], category: "cloud" },
  { canonical: "Docker", aliases: ["docker", "containerization", "containers"], category: "cloud" },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"], category: "cloud" },
  { canonical: "Terraform", aliases: ["terraform", "iac"], category: "cloud" },
  { canonical: "CI/CD", aliases: ["ci/cd", "cicd", "github actions", "gitlab ci", "jenkins"], category: "cloud" },
  { canonical: "Git", aliases: ["git", "github", "gitlab", "bitbucket"], category: "cloud" },
  { canonical: "Linux", aliases: ["linux", "unix", "bash"], category: "cloud" },
  { canonical: "Vercel", aliases: ["vercel"], category: "cloud" },
  { canonical: "Monitoring & Observability", aliases: ["datadog", "prometheus", "grafana", "sentry", "opentelemetry"], category: "cloud" },
  { canonical: "Kafka", aliases: ["kafka", "rabbitmq", "sqs", "event-driven"], category: "cloud" },

  // AI & Data
  { canonical: "Machine Learning", aliases: ["machine learning", "ml", "scikit-learn", "sklearn"], category: "ai" },
  { canonical: "Deep Learning", aliases: ["deep learning", "pytorch", "tensorflow", "keras"], category: "ai" },
  { canonical: "LLMs & GenAI", aliases: ["llm", "llms", "generative ai", "genai", "gen ai", "openai api", "gemini api", "gpt-4", "langchain", "langgraph", "prompt engineering"], category: "ai" },
  { canonical: "RAG", aliases: ["rag", "retrieval augmented generation", "embeddings"], category: "ai" },
  { canonical: "NLP", aliases: ["nlp", "natural language processing", "transformers", "huggingface"], category: "ai" },
  { canonical: "Pandas", aliases: ["pandas", "numpy"], category: "data" },
  { canonical: "Apache Spark", aliases: ["spark", "pyspark"], category: "data" },
  { canonical: "dbt", aliases: ["dbt"], category: "data" },
  { canonical: "Airflow", aliases: ["airflow", "dagster", "prefect"], category: "data" },
  { canonical: "Data Visualization", aliases: ["tableau", "power bi", "looker", "recharts", "d3.js"], category: "data" },
  { canonical: "ETL Pipelines", aliases: ["etl", "elt", "data pipeline", "data pipelines"], category: "data" },
  { canonical: "A/B Testing", aliases: ["a/b testing", "ab testing", "experimentation"], category: "data" },

  // Mobile
  { canonical: "React Native", aliases: ["react native", "expo"], category: "mobile" },
  { canonical: "Flutter", aliases: ["flutter", "dart"], category: "mobile" },
  { canonical: "Swift / iOS", aliases: ["swift", "swiftui", "ios development"], category: "mobile" },
  { canonical: "Kotlin / Android", aliases: ["kotlin", "jetpack compose", "android development"], category: "mobile" },

  // Testing & Security
  { canonical: "Jest / Vitest", aliases: ["jest", "vitest", "unit testing", "testing library"], category: "testing" },
  { canonical: "Playwright / Cypress", aliases: ["playwright", "cypress", "selenium", "e2e testing"], category: "testing" },
  { canonical: "OAuth 2.0 / JWT", aliases: ["oauth", "oauth2", "jwt", "rbac", "sso", "authentication"], category: "security" },
  { canonical: "OWASP / Security", aliases: ["owasp", "cybersecurity", "penetration testing", "appsec", "soc 2"], category: "security" },

  // Design & Product
  { canonical: "Figma", aliases: ["figma"], category: "design" },
  { canonical: "UI/UX Design", aliases: ["ui/ux", "ux design", "ui design", "user experience", "user interface"], category: "design" },
  { canonical: "Design Systems", aliases: ["design system", "design systems", "component library"], category: "design" },
  { canonical: "User Research", aliases: ["user research", "usability testing", "wireframing", "prototyping"], category: "design" },
  { canonical: "Product Management", aliases: ["product management", "product roadmap", "prd", "product strategy"], category: "product" },
  { canonical: "Agile / Scrum", aliases: ["agile", "scrum", "kanban", "jira"], category: "product" },
  { canonical: "System Design", aliases: ["system design", "architecture", "scalability", "high availability"], category: "product" },
  { canonical: "Stripe / Payments", aliases: ["stripe", "payments", "billing", "razorpay"], category: "business" },
  { canonical: "SaaS Metrics", aliases: ["saas metrics", "b2b saas", "arr", "mrr", "churn"], category: "business" },
];

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasMatches(textLower: string, alias: string): boolean {
  const escaped = escapeRegex(alias);
  // Allow non-alphanumeric boundaries so tokens like C#, Next.js, CI/CD, Node.js match accurately
  const re = new RegExp(`(^|[^a-z0-9+])${escaped}([^a-z0-9+#]|$)`, "i");
  return re.test(textLower);
}

export function extractSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const def of SKILL_TAXONOMY) {
    if (def.aliases.some((alias) => aliasMatches(lower, alias))) {
      found.push(def.canonical);
    }
  }
  return found;
}

export function findSkillEvidenceLine(text: string, skillCanonical: string): string | null {
  const def = SKILL_TAXONOMY.find(
    (s) => s.canonical.toLowerCase() === skillCanonical.toLowerCase()
  );
  const aliases = def ? def.aliases : [skillCanonical.toLowerCase()];
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (aliases.some((alias) => aliasMatches(lower, alias))) {
      return line.length > 160 ? `${line.slice(0, 157)}...` : line;
    }
  }
  return null;
}
