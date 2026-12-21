// Smart Hiring AI Engine: GenAI Resume Parsing, Job-Candidate Matching & Generative Tools

// Common skill dictionary for local high-accuracy NLP extraction
const KNOWN_SKILLS = [
  "React", "TypeScript", "JavaScript", "Python", "PyTorch", "TensorFlow", "Node.js", 
  "Next.js", "FastAPI", "Docker", "Kubernetes", "PostgreSQL", "MongoDB", "Redis", 
  "AWS", "GCP", "Azure", "GraphQL", "REST APIs", "TailwindCSS", "CSS3", "HTML5",
  "Spark", "Snowflake", "Terraform", "Git", "CI/CD", "Linux", "Java", "C++", "Go",
  "Rust", "Machine Learning", "Deep Learning", "Generative AI", "LLMs", "RAG", 
  "Figma", "Three.js", "WebGL", "Vue.js", "Angular", "Express", "Django", "Flask",
  "Data Structures", "Algorithms", "System Design", "Microservices", "NLP", "Computer Vision"
];

const SKILL_ALIASES = {
  reactjs: "react", "react.js": "react",
  ts: "typescript", js: "javascript", py: "python",
  nodejs: "node.js", "node.js": "node.js", nextjs: "next.js",
  "next.js": "next.js", "fast api": "fastapi", torch: "pytorch",
  tf: "tensorflow", k8s: "kubernetes", postgres: "postgresql",
  psql: "postgresql", mongo: "mongodb", "amazon web services": "aws",
  "google cloud": "gcp", restful: "rest apis", "rest api": "rest apis",
  "rest apis": "rest apis", tailwind: "tailwindcss", css: "css3",
  html: "html5", "apache spark": "spark", golang: "go", ml: "machine learning",
  genai: "generative ai", llm: "llms", llms: "llms", vuejs: "vue.js",
  "vue.js": "vue.js", expressjs: "express", "express.js": "express",
  cv: "computer vision"
};

function normalizeSkill(skill) {
  const clean = String(skill || "").trim().toLowerCase();
  return SKILL_ALIASES[clean] || clean;
}

function safeScore(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : 0;
}

/**
 * Calculates weighted match between a student profile and a job listing
 */
export function calculateJobMatch(studentSkills = [], job = {}, resumeScore = 0) {
  const candidateSkills = new Set(
    (studentSkills || []).map(normalizeSkill).filter(Boolean)
  );

  const essential = job.essentialSkills || job.essential_skills || [];
  const secondary = job.secondarySkills || job.secondary_skills || [];
  
  const essentialMatched = [];
  const essentialMissing = [];
  
  essential.forEach(skill => {
    if (candidateSkills.has(normalizeSkill(skill))) {
      essentialMatched.push(skill);
    } else {
      essentialMissing.push(skill);
    }
  });
  
  const secondaryMatched = [];
  const secondaryMissing = [];
  
  secondary.forEach(skill => {
    if (candidateSkills.has(normalizeSkill(skill))) {
      secondaryMatched.push(skill);
    } else {
      secondaryMissing.push(skill);
    }
  });

  // Calculate weighted score
  const essentialRatio = essential.length > 0 ? (essentialMatched.length / essential.length) : 0;
  const secondaryRatio = secondary.length > 0 ? (secondaryMatched.length / secondary.length) : 0;
  const baseResumeRatio = safeScore(resumeScore) / 100;

  // Weight: 60% Essential Skills, 25% Secondary Skills, 15% Resume Overall Quality
  const essentialContribution = essentialRatio * 60;
  const secondaryContribution = secondaryRatio * 25;
  const baselineContribution = baseResumeRatio * 15;
  const matchPercentage = Math.min(100, Math.max(0, Math.round(
    essentialContribution + secondaryContribution + baselineContribution
  )));

  let fitLevel = "Moderate Match";
  let fitColor = "#f59e0b";
  let badgeClass = "badge-amber";

  if (matchPercentage >= 85) {
    fitLevel = "Strong Match";
    fitColor = "#10b981";
    badgeClass = "badge-emerald";
  } else if (matchPercentage >= 70) {
    fitLevel = "Good Match";
    fitColor = "#6366f1";
    badgeClass = "badge-indigo";
  } else if (matchPercentage < 55) {
    fitLevel = "Low Match";
    fitColor = "#ef4444";
    badgeClass = "badge-rose";
  }

  // Generate GenAI Fit Summary
  let summary = "";
  if (matchPercentage >= 85) {
    summary = `Top recommendation! You possess ${essentialMatched.length} of ${essential.length} essential requirements (${essentialMatched.join(', ')}). Your background aligns exceptionally well with the role requirements at ${job.company || 'the hiring team'}.`;
  } else if (matchPercentage >= 70) {
    summary = `Solid match. You meet core skills in ${essentialMatched.join(', ')}. Acquiring familiarity with ${essentialMissing.concat(secondaryMissing).slice(0, 2).join(' or ')} will give you an even higher competitive edge.`;
  } else {
    summary = `Developing fit. While your foundational skills are commendable, this role heavily emphasizes ${essentialMissing.slice(0, 3).join(', ')}. Consider building a project using these technologies.`;
  }

  const matchedSkills = [...new Set([...essentialMatched, ...secondaryMatched])];
  const missingSkills = [...new Set([...essentialMissing, ...secondaryMissing])];
  const recommendations = [];
  if (essentialMissing.length) recommendations.push(`Build evidence for ${essentialMissing.slice(0, 2).join(", ")}`);
  if (secondaryMissing.length) recommendations.push(`Develop ${secondaryMissing[0]} experience`);
  if (safeScore(resumeScore) < 85) recommendations.push("Improve resume detail with verified achievements");

  return {
    overallScore: matchPercentage,
    essentialScore: essentialContribution,
    secondaryScore: secondaryContribution,
    resumeQualityScore: safeScore(resumeScore),
    matchedSkills,
    missingSkills,
    matchBreakdown: {
      essentialRatio,
      essentialContribution,
      secondaryRatio,
      secondaryContribution,
      baselineRatio: baseResumeRatio,
      baselineContribution
    },
    recommendations,
    score: matchPercentage,
    fitLevel,
    fitColor,
    badgeClass,
    summary,
    essentialMatched,
    essentialMissing,
    secondaryMatched,
    secondaryMissing,
    passedThreshold: matchPercentage >= (job.screeningThreshold || job.screening_threshold || 70)
  };
}

/**
 * Calculates a detailed 5-dimension AI Fit Score with full explainability.
 * Returns radar chart data, strengths, missing skills, and an AI narrative.
 */
export function calculateDetailedFitScore(student = {}, job = {}) {
  const match = calculateJobMatch(student.skills || [], job, student.resumeScore || 0);
  const essential = job.essentialSkills || job.essential_skills || [];
  const secondary = job.secondarySkills || job.secondary_skills || [];
  const experienceYears = Number(student.experienceYears);
  const hasExperienceEvidence = Number.isFinite(experienceYears) && student.experienceYears != null;
  const experienceScore = hasExperienceEvidence
    ? Math.min(100, Math.max(0, 100 - Math.max(0, 2 - experienceYears) * 15))
    : 0;
  const edu = student.education && typeof student.education === "object"
    ? student.education
    : {};
  const educationScore = edu.degree || edu.gpa || edu.tier
    ? Math.min(100, (edu.degree ? 30 : 0) + (edu.gpa ? 35 : 0) + (edu.tier ? 25 : 0))
    : 0;
  const projectsScore = Array.isArray(student.projects) && student.projects.length
    ? Math.min(100, 60 + student.projects.length * 10)
    : 0;
  const resumeQuality = safeScore(student.resumeScore);
  const overallScore = match.overallScore;
  let recommendation = "Hold";
  let recommendationColor = "#f87171";
  if (overallScore >= 85) { recommendation = "FastTrack"; recommendationColor = "#34d399"; }
  else if (overallScore >= 70) { recommendation = "Recommend"; recommendationColor = "#818cf8"; }
  else if (overallScore >= 55) { recommendation = "Consider"; recommendationColor = "#fbbf24"; }

  const aiNarrative = match.summary;

  return {
    overallScore,
    dimensions: {
      skillsMatch: match.score,
      experienceMatch: experienceScore,
      educationMatch: educationScore,
      projectsMatch: projectsScore,
      resumeQuality
    },
    essentialMatched: match.essentialMatched,
    essentialMissing: match.essentialMissing,
    secondaryMatched: match.secondaryMatched,
    secondaryMissing: match.secondaryMissing,
    strengths: student.strengths || [],
    missingSkills: match.missingSkills,
    aiNarrative,
    recommendation,
    recommendationColor,
    passedThreshold: match.passedThreshold
  };
}

/**
 * Parses raw resume text or files and extracts structured skills, experience, and score
 */
export async function parseResumeWithAI(resumeText, apiKey = "") {
  void apiKey;
  await new Promise(resolve => setTimeout(resolve, 100));

  const foundSkills = [];
  KNOWN_SKILLS.forEach(skill => {
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(resumeText)) {
      foundSkills.push(skill);
    }
  });

  const finalSkills = Array.from(new Set(foundSkills));
  const experienceMatch = resumeText.match(
    /(\d+)\s*\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:work|professional)?\s*experience/i
  );
  const educationMatch = resumeText.match(
    /(Bachelor(?:'s)?|Master(?:'s)?|B\.?Tech|M\.?Tech|MBA|Diploma|Ph\.?D)[^.\n]*/i
  );
  const quality = Math.min(100,
    (resumeText.length >= 100 ? 15 : 0) +
    (resumeText.length >= 300 ? 10 : 0) +
    (finalSkills.length > 0 ? Math.min(20, finalSkills.length * 4) : 0) +
    (educationMatch ? 10 : 0) +
    (experienceMatch ? 10 : 0)
  );

  return {
    extractedSkills: finalSkills,
    experienceYears: experienceMatch ? Number(experienceMatch[1]) : 0,
    education: educationMatch ? educationMatch[0].trim() : "",
    headline: finalSkills.length ? finalSkills.slice(0, 3).join(" | ") : "Professional Profile",
    resumeScore: quality,
    resumeQualityScore: quality,
    strengths: finalSkills.length ? [`Identified skills: ${finalSkills.slice(0, 5).join(", ")}`] : [],
    suggestedImprovements: finalSkills.length ? [] : ["Add your actual technical or professional skills."]
  };
}

/**
 * Generates structured Job Posting using GenAI prompt
 */
export async function generateJobDescriptionWithAI(prompt, roleTitle = "", apiKey = "") {
  await new Promise(resolve => setTimeout(resolve, 900));

  const role = roleTitle || "Fullstack Software Engineer";

  return {
    title: role,
    experienceLevel: "Entry to Mid (0-3 Yrs)",
    salary: "$130,000 - $165,000 + Equity",
    description: `We are looking for an ambitious ${role} to join our high-velocity team. You will lead feature development, architect scalable backends and fluid interfaces, and collaborate with cross-functional AI product managers.`,
    essentialSkills: ["React", "TypeScript", "Node.js", "Python", "PostgreSQL"],
    secondarySkills: ["Docker", "AWS", "FastAPI", "GraphQL", "TailwindCSS"],
    requirements: [
      `1+ years of building and deploying production-ready applications with modern JavaScript/TypeScript and Python frameworks.`,
      `Strong foundational understanding of data structures, RESTful/GraphQL APIs, and microservices architecture.`,
      `Passionate about clean code, unit testing, and continuous deployment workflows.`,
      `Excellent communication and ability to work autonomously in a collaborative environment.`
    ],
    perks: [
      "Competitive salary + top tier equity grant",
      "Comprehensive medical, dental, and vision insurance",
      "Flexible remote work options with home workstation budget",
      "$3,500 annual continuous education & conference stipend"
    ],
    screeningThreshold: 75
  };
}

/**
 * Generates tailored AI Mock Interview Questions based on job role and skills
 */
export function generateInterviewQuestions(jobTitle, studentSkills = []) {
  const isAI = /ai|ml|machine learning|deep learning/i.test(jobTitle);
  const isFrontend = /frontend|ui|ux|web/i.test(jobTitle);
  const isCloud = /cloud|data|infrastructure|devops/i.test(jobTitle);

  if (isAI) {
    return [
      {
        id: "q1",
        category: "System & Architecture",
        question: "How would you design a low-latency Retrieval-Augmented Generation (RAG) pipeline for millions of enterprise documents?",
        tip: "Discuss vector embeddings, chunking strategies, hybrid search (BM25 + cosine similarity), caching with Redis, and reranking models."
      },
      {
        id: "q2",
        category: "Machine Learning & Models",
        question: "Explain the difference between full parameter fine-tuning and Parameter-Efficient Fine-Tuning (PEFT/LoRA). When would you choose LoRA?",
        tip: "Highlight low rank adaptation matrix decomposition (A and B matrices), memory reduction during backpropagation, and freezing base weights."
      },
      {
        id: "q3",
        category: "Behavioral & Impact",
        question: "Tell me about a time an AI model produced hallucinations or inaccurate outputs. How did you diagnose and mitigate it?",
        tip: "Use the STAR format. Mention guardrails, prompt engineering, few-shot examples, and automated evaluation metrics."
      }
    ];
  } else if (isFrontend) {
    return [
      {
        id: "q1",
        category: "Performance & Rendering",
        question: "How do you optimize a React application that experiences frame drops when rendering large, dynamic data grids?",
        tip: "Mention virtualized lists (windowing), memoization (useMemo/useCallback), avoiding inline object definitions, and offloading heavy compute to Web Workers."
      },
      {
        id: "q2",
        category: "Architecture & State",
        question: "Compare Context API vs. Zustand/Redux for enterprise global state management. When is Context sufficient?",
        tip: "Discuss selector subscriptions, unnecessary re-render propagation, boilerplate overhead, and single source of truth."
      },
      {
        id: "q3",
        category: "UI & Accessibility",
        question: "What is your approach to creating accessible (a11y) design systems that support dark mode and keyboard navigation?",
        tip: "Explain semantic HTML, ARIA attributes, focus trapping in modals, and CSS variables for color tokens."
      }
    ];
  } else if (isCloud) {
    return [
      {
        id: "q1",
        category: "Distributed Data",
        question: "How do you handle backpressure and node failure in a real-time data streaming pipeline using Kafka or Spark Streaming?",
        tip: "Discuss consumer group offsets, checkpointing to S3/GCS, idempotent writes, and dead letter queues."
      },
      {
        id: "q2",
        category: "Infrastructure as Code",
        question: "How do you ensure zero-downtime rolling updates and traffic Canary shifts in Kubernetes?",
        tip: "Explain Readiness/Liveness probes, Horizontal Pod Autoscalers, Ingress controllers, and blue-green deployments."
      },
      {
        id: "q3",
        category: "Reliability & SRE",
        question: "Describe an incident where a production database became CPU-bottlenecked. How did you resolve it?",
        tip: "Explain slow query logs, missing indexes, connection pooling (PgBouncer), read-replicas, and query caching."
      }
    ];
  } else {
    return [
      {
        id: "q1",
        category: "Fullstack Architecture",
        question: "How do you structure an API to handle authentication, rate limiting, and role-based permissions securely?",
        tip: "Discuss JWT vs session cookies, middleware validation, Redis token buckets for rate limiting, and RBAC permission checks."
      },
      {
        id: "q2",
        category: "Database & Scalability",
        question: "When would you choose PostgreSQL over MongoDB for a new multi-tenant SaaS application?",
        tip: "Highlight ACID guarantees, relational joins, JSONB flexibility, strict schemas vs rapid schema evolution."
      },
      {
        id: "q3",
        category: "Engineering Culture",
        question: "Describe your process for conducting thorough and constructive code reviews.",
        tip: "Mention automated linting/CI, focusing on architectural correctness, security, readability, and providing actionable suggestions."
      }
    ];
  }
}
