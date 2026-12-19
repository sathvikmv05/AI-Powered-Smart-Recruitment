export const initialColleges = [
  {
    id: "col_1",
    name: "Stanford University",
    department: "Career Development & Corporate Relations Cell",
    role: "college",
    headName: "Dr. Amanda Foster",
    headTitle: "Dean of Placement & Corporate Relations",
    email: "tpo@stanford.edu",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    logo: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=80",
    location: "Stanford, CA",
    totalStudents: 420,
    placedStudents: 384,
    placementRate: "91.4%",
    averagePackage: "$152,000 / yr",
    highestPackage: "$225,000 / yr",
    partnerCompaniesCount: 28,
    accreditation: "Tier-1 NAAC / ABET A++"
  },
  {
    id: "col_2",
    name: "Massachusetts Institute of Technology",
    department: "MIT Career Advising & Professional Development (CAPD)",
    role: "college",
    headName: "Prof. Robert Hayes",
    headTitle: "Director of Technical Placements",
    email: "careers@mit.edu",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    logo: "https://images.unsplash.com/photo-1562774053-701939374585?w=100&auto=format&fit=crop&q=80",
    location: "Cambridge, MA",
    totalStudents: 380,
    placedStudents: 358,
    placementRate: "94.2%",
    averagePackage: "$165,000 / yr",
    highestPackage: "$240,000 / yr",
    partnerCompaniesCount: 35,
    accreditation: "Tier-1 Global Top"
  }
];

export const initialStudents = [
  {
    id: "stu_1",
    name: "Alex Rivera",
    email: "alex.rivera@stanford.edu",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    role: "student",
    collegeId: "col_1",
    collegeName: "Stanford University",
    eligibilityCleared: true,
    placementStatus: "In Process",
    placedCompany: null,
    headline: "Computer Science Senior @ Stanford | AI & Fullstack Developer",
    university: "Stanford University",
    degree: "B.S. Computer Science",
    graduationYear: "2026",
    gpa: "3.92",
    location: "San Francisco, CA (Open to Remote)",
    bio: "Passionate about building scalable AI-integrated web applications, transformer-based agents, and reactive frontends. Completed internships at Techstars startup & open-source contributor.",
    experienceYears: 2,
    education: {
      degree: "B.S. Computer Science",
      university: "Stanford University",
      gpa: "3.92",
      graduationYear: "2026",
      tier: "Tier-1 Global Top"
    },
    skills: [
      "React", "TypeScript", "Python", "PyTorch", "Node.js",
      "Next.js", "TailwindCSS", "PostgreSQL", "Docker", "FastAPI", "GraphQL"
    ],
    projects: [
      {
        name: "NeuralCanvas",
        description: "Generative AI creative assistant built with Next.js, WebGL, and Gemini API. 2k+ GitHub stars.",
        tech: ["Next.js", "WebGL", "Gemini API", "TypeScript"],
        impact: "2,000+ GitHub stars, 500+ active users"
      },
      {
        name: "Distributed Job Queue",
        description: "Microservices worker pool built in Node.js, Redis, and Docker for high-throughput task processing.",
        tech: ["Node.js", "Redis", "Docker", "PostgreSQL"],
        impact: "Handles 10K+ tasks/min, used in production at Synthetix AI"
      },
      {
        name: "RAG Search Pipeline",
        description: "Multi-modal Retrieval-Augmented Generation pipeline using FastAPI, Qdrant, and PyTorch.",
        tech: ["FastAPI", "PyTorch", "Qdrant", "Python"],
        impact: "45% latency reduction, deployed for 12,000+ enterprise users"
      }
    ],
    resumeText: `ALEX RIVERA
Email: alex.rivera@stanford.edu | GitHub: github.com/alexrivera-ai | LinkedIn: linkedin.com/in/alexrivera

EDUCATION:
Stanford University - B.S. in Computer Science (GPA: 3.92 / 4.0) | Expected May 2026
Relevant Coursework: Machine Learning, Distributed Systems, Web Applications, Algorithms, Cloud Architecture.

TECHNICAL SKILLS:
- Languages: Python, TypeScript, JavaScript, SQL, C++
- Frameworks: React, Next.js, Node.js, FastAPI, PyTorch, Express
- Cloud & Tools: Docker, AWS (S3, Lambda), Git, PostgreSQL, Redis, n8n, GraphQL

EXPERIENCE:
Software Engineering Intern | Synthetix AI (Summer 2025)
- Architected a multi-modal RAG search pipeline using Python, FastAPI, and Qdrant vector database, cutting query latency by 45%.
- Built dynamic React frontend dashboards with real-time WebSocket streams for 12,000+ active enterprise users.

Undergraduate AI Researcher | Stanford AI Lab (2024 - Present)
- Fine-tuned open-source LLMs using LoRA/PEFT on domain-specific datasets, increasing classification accuracy by 18%.

PROJECTS:
- NeuralCanvas: Generative AI creative assistant built with Next.js, WebGL, and Gemini API. 2k+ GitHub stars.
- Distributed Job Queue: Microservices worker pool built in Node.js, Redis, and Docker.`,
    resumeScore: 94,
    strengths: [
      "Extensive Fullstack + Generative AI portfolio",
      "High GPA (3.92) & Stanford CS credentials",
      "Production experience with PyTorch, React, & Cloud Deployments",
      "Open-source contributor with 2K+ GitHub stars"
    ],
    suggestedImprovements: [
      "Add Kubernetes container orchestration certification",
      "Include system architecture metrics in recent projects"
    ]
  },
  {
    id: "stu_2",
    name: "Elena Rostova",
    email: "elena.r@mit.edu",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    role: "student",
    collegeId: "col_2",
    collegeName: "Massachusetts Institute of Technology",
    eligibilityCleared: true,
    placementStatus: "Placed",
    placedCompany: "Google DeepMind ($185,000)",
    headline: "Data Science & Cloud Architect Graduate Student @ MIT",
    university: "Massachusetts Institute of Technology",
    degree: "M.S. Data Science & Engineering",
    graduationYear: "2026",
    gpa: "3.96",
    location: "Cambridge, MA",
    bio: "Specializing in Large Scale Data Pipelines, Spark, Distributed AI Training, and AWS Cloud Engineering.",
    experienceYears: 4,
    education: {
      degree: "M.S. Data Science & Engineering",
      university: "Massachusetts Institute of Technology",
      gpa: "3.96",
      graduationYear: "2026",
      tier: "Tier-1 Global Top"
    },
    skills: ["Python", "AWS", "Spark", "Kubernetes", "PostgreSQL", "Snowflake", "Terraform", "Docker", "PyTorch"],
    projects: [
      {
        name: "Petabyte Pipeline",
        description: "End-to-end data lake architecture processing 2PB+ of genomic data using Spark and Kubernetes.",
        tech: ["Apache Spark", "Kubernetes", "AWS S3", "Python"],
        impact: "Reduced data processing time by 60% for MIT research lab"
      },
      {
        name: "CloudOps Automation Suite",
        description: "Infrastructure-as-code platform for automated multi-cloud deployments using Terraform and AWS.",
        tech: ["Terraform", "AWS", "Docker", "Python"],
        impact: "Saves 200+ engineering hours/month at a Fortune 500 company"
      }
    ],
    resumeText: `ELENA ROSTOVA
MIT Graduate Student | Data Science & Cloud Infrastructure
Technical expertise in Big Data pipelines (Spark, Kafka), Cloud Automation (Terraform, AWS, GCP), and Deep Learning.

EXPERIENCE:
Data Engineer Intern | Amazon Web Services (2025)
- Designed and deployed distributed Spark streaming pipelines processing 500GB+/hour.
- Automated infrastructure provisioning with Terraform, reducing deployment time by 70%.

Research Assistant | MIT CSAIL Data Lab (2024-Present)
- Co-authored paper on distributed ML training optimization, submitted to NeurIPS 2026.`,
    resumeScore: 96,
    strengths: [
      "Top-tier Big Data & Cloud skill set",
      "Strong algorithmic foundations",
      "Published research at MIT CSAIL",
      "Production AWS & Spark experience from internship"
    ],
    suggestedImprovements: [
      "Add more frontend UI collaboration examples",
      "Expand experience with real-time streaming architectures"
    ]
  },
  {
    id: "stu_3",
    name: "David Kim",
    email: "david.kim@stanford.edu",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    role: "student",
    collegeId: "col_1",
    collegeName: "Stanford University",
    eligibilityCleared: true,
    placementStatus: "Eligible",
    placedCompany: null,
    headline: "Frontend & UI/UX Specialist @ Stanford",
    university: "Stanford University",
    degree: "B.S. Symbolic Systems & Computer Science",
    graduationYear: "2026",
    gpa: "3.85",
    location: "Palo Alto, CA",
    bio: "Passionate about crafting pixel-perfect, high-performance user interfaces with Three.js, WebGL, and React. Design system architect with a deep love for accessibility.",
    experienceYears: 1,
    education: {
      degree: "B.S. Symbolic Systems & Computer Science",
      university: "Stanford University",
      gpa: "3.85",
      graduationYear: "2026",
      tier: "Tier-1 Global Top"
    },
    skills: ["React", "Vue.js", "TypeScript", "Figma", "CSS3", "Three.js", "TailwindCSS", "Next.js"],
    projects: [
      {
        name: "Fluid UI Design System",
        description: "Comprehensive React component library with 50+ components, dark/light mode, and full a11y compliance.",
        tech: ["React", "TypeScript", "CSS3", "Storybook"],
        impact: "Adopted by 3 Stanford student-led startups"
      },
      {
        name: "3D Portfolio Experience",
        description: "Immersive WebGL portfolio built with Three.js and GLSL shaders, featured on Awwwards.",
        tech: ["Three.js", "WebGL", "GLSL", "Next.js"],
        impact: "Featured on Awwwards, 15K+ unique visitors"
      }
    ],
    resumeText: `DAVID KIM
UI/UX Engineering & Frontend Craftsmanship. Expert in WebGL, Three.js, React, Design Systems, and accessible web standards.

EXPERIENCE:
Frontend Engineering Intern | Figma Labs (Summer 2025)
- Built interactive canvas components in React and TypeScript for Figma's new prototyping toolset.
- Improved paint performance by 35% using GPU-accelerated CSS and requestAnimationFrame optimizations.`,
    resumeScore: 89,
    strengths: [
      "World-class design engineering & Three.js expertise",
      "Figma Labs internship — direct industry alignment",
      "Awwwards-featured portfolio project"
    ],
    suggestedImprovements: [
      "Expand backend database experience",
      "Add Node.js or Python API development examples"
    ]
  }
];

export const initialRecruiters = [
  {
    id: "rec_1",
    name: "Sarah Chen",
    company: "Stripe",
    role: "recruiter",
    email: "sarah.chen@stripe.com",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
    title: "Lead Technical Recruiter",
    verified: true,
    hiringTeam: "Global Infrastructure & Platform Engineering",
    activeJobsCount: 4,
    collegePartnerships: [
      { collegeId: "col_1", collegeName: "Stanford University", status: "Approved", driveApproved: true },
      { collegeId: "col_2", collegeName: "MIT", status: "Approved", driveApproved: true }
    ]
  },
  {
    id: "rec_2",
    name: "Marcus Brody",
    company: "OpenAI",
    role: "recruiter",
    email: "m.brody@openai.com",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    title: "Head of University & Early Career Talent",
    verified: true,
    hiringTeam: "Applied AI & Developer Ecosystem",
    activeJobsCount: 3,
    collegePartnerships: [
      { collegeId: "col_1", collegeName: "Stanford University", status: "Approved", driveApproved: true },
      { collegeId: "col_2", collegeName: "MIT", status: "Pending Approval", driveApproved: false }
    ]
  },
  {
    id: "rec_3",
    name: "Priya Patel",
    company: "Google DeepMind",
    role: "recruiter",
    email: "priyap@google.com",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    title: "Staff Talent Partner",
    verified: true,
    hiringTeam: "Agentic Systems & Core Research",
    activeJobsCount: 5,
    collegePartnerships: [
      { collegeId: "col_1", collegeName: "Stanford University", status: "Approved", driveApproved: true },
      { collegeId: "col_2", collegeName: "MIT", status: "Approved", driveApproved: true }
    ]
  }
];

export const initialCampusDrives = [
  {
    id: "drive_1",
    collegeId: "col_1",
    collegeName: "Stanford University",
    recruiterId: "rec_1",
    recruiterName: "Sarah Chen",
    company: "Stripe",
    title: "Stripe Fall 2026 On-Campus AI & Fullstack Placement Drive",
    jobId: "job_1",
    driveDate: "2026-09-18",
    minGpaRequirement: 3.5,
    eligibleDepartments: ["Computer Science", "Electrical Engineering", "Symbolic Systems"],
    status: "Confirmed",
    registeredCandidatesCount: 24,
    salaryOffer: "$145,000 - $175,000 + Equity",
    venue: "Stanford Packard Building & Virtual n8n Gateway"
  },
  {
    id: "drive_2",
    collegeId: "col_1",
    collegeName: "Stanford University",
    recruiterId: "rec_2",
    recruiterName: "Marcus Brody",
    company: "OpenAI",
    title: "OpenAI Campus Hack & FastTrack Hiring Drive",
    jobId: "job_2",
    driveDate: "2026-09-25",
    minGpaRequirement: 3.7,
    eligibleDepartments: ["Computer Science", "AI & Robotics", "Applied Math"],
    status: "Confirmed",
    registeredCandidatesCount: 38,
    salaryOffer: "$180,000 - $225,000 + Equity",
    venue: "Gates Computer Science Building Hall A"
  }
];

export const initialAdmin = {
  id: "admin_1",
  name: "Dr. Jonathan Vance",
  email: "admin.vance@smarthire.org",
  role: "admin",
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
  title: "Chief Academic & Hiring System Administrator",
  permissions: ["ALL_ACCESS", "USER_MODERATION", "N8N_PIPELINES", "AUDIT_LOGS", "SYSTEM_CONFIG"]
};

export const initialJobs = [
  {
    id: "job_1",
    title: "AI Fullstack Engineer (Early Career)",
    company: "Stripe",
    recruiterId: "rec_1",
    recruiterName: "Sarah Chen",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80",
    location: "San Francisco, CA / Remote",
    type: "Full-Time",
    experienceLevel: "Entry / Early Career (0-2 Yrs)",
    salary: "$145,000 - $175,000 + Equity",
    postedDate: "2026-08-28",
    deadline: "2026-09-30",
    description: `We are looking for an exceptional Early Career Fullstack Engineer to build the next generation of AI-driven developer payment tools at Stripe. You will work across modern React frontends, robust Node.js/Python microservices, and AI integrations.`,
    essentialSkills: ["React", "TypeScript", "Python", "Node.js"],
    secondarySkills: ["FastAPI", "Docker", "PostgreSQL", "PyTorch", "GraphQL"],
    requirements: [
      "Bachelor's or Master's in Computer Science or equivalent practical experience",
      "Demonstrated experience with React, TypeScript, and modern backend services",
      "Experience or keen interest in building LLM / GenAI powered user workflows",
      "Solid understanding of RESTful APIs, database modeling, and automated testing"
    ],
    perks: [
      "Generous health & wellness stipend",
      "Annual $4,000 continuous learning budget",
      "Comprehensive 401(k) matching",
      "Flexible remote-first culture"
    ],
    status: "active",
    featured: true,
    applicantsCount: 18,
    screeningThreshold: 75,
    approvedColleges: ["col_1", "col_2"]
  },
  {
    id: "job_2",
    title: "GenAI Research & Systems Engineer",
    company: "OpenAI",
    recruiterId: "rec_2",
    recruiterName: "Marcus Brody",
    logo: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=100&auto=format&fit=crop&q=80",
    location: "San Francisco, CA",
    type: "Full-Time",
    experienceLevel: "Entry to Mid (1-3 Yrs)",
    salary: "$180,000 - $225,000 + Equity",
    postedDate: "2026-08-30",
    deadline: "2026-10-15",
    description: `Join the Applied AI team at OpenAI. Help design inference pipelines, fine-tune models, and deploy reliable LLM agents capable of handling billions of token interactions safely.`,
    essentialSkills: ["Python", "PyTorch", "Docker", "FastAPI"],
    secondarySkills: ["Kubernetes", "AWS", "Next.js", "Redis"],
    requirements: [
      "Degree in Computer Science, Machine Learning, or related technical field",
      "Proficiency with PyTorch, distributed training concepts, or LoRA fine-tuning",
      "Experience architecting high-throughput REST or gRPC microservices in Python",
      "Passion for safe, beneficial Artificial General Intelligence"
    ],
    perks: [
      "Top-of-market compensation + equity package",
      "Unlimited computing credits for research side-projects",
      "Full relocation assistance"
    ],
    status: "active",
    featured: true,
    applicantsCount: 34,
    screeningThreshold: 80,
    approvedColleges: ["col_1"]
  },
  {
    id: "job_3",
    title: "Cloud Data Platform Engineer",
    company: "Google DeepMind",
    recruiterId: "rec_3",
    recruiterName: "Priya Patel",
    logo: "https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=100&auto=format&fit=crop&q=80",
    location: "Mountain View, CA / Hybrid",
    type: "Full-Time",
    experienceLevel: "Early Career (0-2 Yrs)",
    salary: "$150,000 - $185,000 + Stock",
    postedDate: "2026-09-01",
    deadline: "2026-10-01",
    description: `Google DeepMind is expanding its core infrastructure team. We need engineers who love working with petabyte-scale data pipelines, distributed compute frameworks (Spark, Kubernetes), and modern cloud warehouses.`,
    essentialSkills: ["Python", "AWS", "Spark", "Kubernetes", "PostgreSQL"],
    secondarySkills: ["Snowflake", "Terraform", "Docker"],
    requirements: [
      "Experience with modern big data distributed systems",
      "Comfortable with container orchestration (Kubernetes, Docker)",
      "Strong database design and query optimization skills"
    ],
    perks: ["Google campus amenities", "Education tuition reimbursement", "20% Innovation time"],
    status: "active",
    featured: false,
    applicantsCount: 12,
    screeningThreshold: 70,
    approvedColleges: ["col_1", "col_2"]
  },
  {
    id: "job_4",
    title: "Frontend Interaction & UI/UX Engineer",
    company: "Figma Labs",
    recruiterId: "rec_1",
    recruiterName: "Sarah Chen",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80",
    location: "Remote (Global)",
    type: "Full-Time",
    experienceLevel: "Entry / Junior",
    salary: "$130,000 - $160,000",
    postedDate: "2026-08-25",
    deadline: "2026-09-20",
    description: `Craft buttery smooth 60fps web experiences, design system tokens, and interactive canvas components.`,
    essentialSkills: ["React", "TypeScript", "CSS3", "Next.js"],
    secondarySkills: ["Three.js", "Figma", "TailwindCSS", "WebGL"],
    requirements: [
      "Strong portfolio demonstrating high aesthetic standards & responsive UI",
      "Deep understanding of the DOM, browser rendering performance, and accessibility"
    ],
    perks: ["Home office setup budget", "Annual team offsites in Europe/Asia"],
    status: "active",
    featured: false,
    applicantsCount: 22,
    screeningThreshold: 65,
    approvedColleges: ["col_1", "col_2"]
  }
];

export const initialApplications = [
  {
    id: "app_1",
    jobId: "job_1",
    jobTitle: "AI Fullstack Engineer (Early Career)",
    company: "Stripe",
    studentId: "stu_1",
    studentName: "Alex Rivera",
    studentEmail: "alex.rivera@stanford.edu",
    studentAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    collegeId: "col_1",
    collegeName: "Stanford University",
    appliedDate: "2026-08-29",
    matchScore: 95,
    matchBreakdown: {
      essentialMatched: ["React", "TypeScript", "Python", "Node.js"],
      essentialMissing: [],
      secondaryMatched: ["FastAPI", "Docker", "PostgreSQL", "PyTorch", "GraphQL"],
      secondaryMissing: []
    },
    status: "Interview",
    stageHistory: [
      { stage: "Applied", timestamp: "2026-08-29 10:15 AM", note: "Application submitted via Stanford Campus Portal UAG" },
      { stage: "AI Screened", timestamp: "2026-08-29 10:16 AM", note: "n8n AI Screening Webhook triggered: Match Score 95% (Exceeds 75% threshold)" },
      { stage: "Shortlisted", timestamp: "2026-08-30 02:00 PM", note: "Recruiter Sarah Chen approved candidate for technical round" },
      { stage: "Interview", timestamp: "2026-09-02 11:30 AM", note: "Scheduled Round 1: AI & System Architecture Discussion" }
    ],
    aiSummary: "Exceptional match! Candidate has strong hands-on experience in React, Python, and PyTorch from Stanford & Synthetix AI internship. High code quality signals."
  },
  {
    id: "app_2",
    jobId: "job_2",
    jobTitle: "GenAI Research & Systems Engineer",
    company: "OpenAI",
    studentId: "stu_1",
    studentName: "Alex Rivera",
    studentEmail: "alex.rivera@stanford.edu",
    studentAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    collegeId: "col_1",
    collegeName: "Stanford University",
    appliedDate: "2026-09-01",
    matchScore: 91,
    matchBreakdown: {
      essentialMatched: ["Python", "PyTorch", "Docker", "FastAPI"],
      essentialMissing: [],
      secondaryMatched: ["Next.js"],
      secondaryMissing: ["Kubernetes", "AWS", "Redis"]
    },
    status: "AI Screened",
    stageHistory: [
      { stage: "Applied", timestamp: "2026-09-01 04:20 PM", note: "Application submitted" },
      { stage: "AI Screened", timestamp: "2026-09-01 04:21 PM", note: "Automated GenAI parsing passed with 91% match." }
    ],
    aiSummary: "Strong AI research profile with Stanford lab background and PyTorch/LoRA fine-tuning experience. Recommended for FastTrack screening."
  },
  {
    id: "app_3",
    jobId: "job_3",
    jobTitle: "Cloud Data Platform Engineer",
    company: "Google DeepMind",
    studentId: "stu_2",
    studentName: "Elena Rostova",
    studentEmail: "elena.r@mit.edu",
    studentAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    collegeId: "col_2",
    collegeName: "MIT",
    appliedDate: "2026-09-02",
    matchScore: 98,
    matchBreakdown: {
      essentialMatched: ["Python", "AWS", "Spark", "Kubernetes", "PostgreSQL"],
      essentialMissing: [],
      secondaryMatched: ["Snowflake", "Terraform", "Docker"],
      secondaryMissing: []
    },
    status: "Offered",
    stageHistory: [
      { stage: "Applied", timestamp: "2026-09-02 09:00 AM", note: "Direct application via MIT Campus Portal" },
      { stage: "AI Screened", timestamp: "2026-09-02 09:01 AM", note: "Passed automated threshold filter: Score 98%" },
      { stage: "Shortlisted", timestamp: "2026-09-02 01:15 PM", note: "Recruiter Priya Patel flagged candidate for high priority hiring pipeline" },
      { stage: "Interview", timestamp: "2026-09-03 10:00 AM", note: "Completed technical interview with Staff Infrastructure Engineer" },
      { stage: "Offered", timestamp: "2026-09-03 04:00 PM", note: "Official Full-time offer extended: $185,000 + Stock" }
    ],
    aiSummary: "Perfect 98% skill alignment with Spark, Kubernetes, and Terraform cloud automation. Top tier graduate research credentials."
  },
  {
    id: "app_4",
    jobId: "job_4",
    jobTitle: "Frontend Interaction & UI/UX Engineer",
    company: "Figma Labs",
    studentId: "stu_3",
    studentName: "David Kim",
    studentEmail: "david.kim@stanford.edu",
    studentAvatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    collegeId: "col_1",
    collegeName: "Stanford University",
    appliedDate: "2026-09-01",
    matchScore: 92,
    matchBreakdown: {
      essentialMatched: ["React", "TypeScript", "CSS3", "Next.js"],
      essentialMissing: [],
      secondaryMatched: ["Three.js", "Figma", "TailwindCSS"],
      secondaryMissing: ["WebGL"]
    },
    status: "Shortlisted",
    stageHistory: [
      { stage: "Applied", timestamp: "2026-09-01 11:00 AM", note: "Application submitted via Stanford Career Portal" },
      { stage: "AI Screened", timestamp: "2026-09-01 11:01 AM", note: "AI match score 92% — passes 65% threshold" },
      { stage: "Shortlisted", timestamp: "2026-09-02 03:00 PM", note: "Portfolio reviewed — exceptional Three.js work flagged" }
    ],
    aiSummary: "Exceptional frontend portfolio with Figma Labs internship experience. Three.js & design system skills directly match role requirements."
  }
];

export const initialInterviews = [
  {
    id: "int_1",
    applicationId: "app_1",
    candidateName: "Alex Rivera",
    candidateEmail: "alex.rivera@stanford.edu",
    candidateAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    jobTitle: "AI Fullstack Engineer (Early Career)",
    company: "Stripe",
    date: "2026-09-10",
    time: "11:00",
    timezone: "PST",
    interviewer: "Sarah Chen",
    type: "Technical",
    format: "Video Call",
    meetingLink: "https://meet.google.com/abc-defg-hij",
    status: "Confirmed",
    notes: "Focus on system design & AI integration patterns. Candidate has strong PyTorch background.",
    feedback: null
  },
  {
    id: "int_2",
    applicationId: "app_3",
    candidateName: "Elena Rostova",
    candidateEmail: "elena.r@mit.edu",
    candidateAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    jobTitle: "Cloud Data Platform Engineer",
    company: "Google DeepMind",
    date: "2026-09-11",
    time: "14:00",
    timezone: "PST",
    interviewer: "Priya Patel",
    type: "System Design",
    format: "Video Call",
    meetingLink: "https://meet.google.com/xyz-uvwx-yz",
    status: "Completed",
    notes: "Petabyte pipeline architecture discussion.",
    feedback: "Exceptional candidate. Offered full-time position at $185,000."
  },
  {
    id: "int_3",
    applicationId: "app_4",
    candidateName: "David Kim",
    candidateEmail: "david.kim@stanford.edu",
    candidateAvatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    jobTitle: "Frontend Interaction & UI/UX Engineer",
    company: "Figma Labs",
    date: "2026-09-14",
    time: "10:00",
    timezone: "PST",
    interviewer: "Sarah Chen",
    type: "Portfolio Review",
    format: "In-Person",
    meetingLink: null,
    status: "Scheduled",
    notes: "Review Three.js projects and design system architecture.",
    feedback: null
  }
];

export const initialN8nWorkflows = [
  {
    id: "wf_1",
    name: "Automated Resume Screening & AI Scoring",
    description: "Triggered instantly when a student applies. Parses resume with GenAI, computes weighted skill match, evaluates thresholds, and routes to Recruiter ATS & College TPO.",
    status: "active",
    trigger: "Webhook: POST /api/applications/submit",
    executionsCount: 142,
    nodes: [
      { id: "node_1", label: "Webhook Trigger", type: "trigger", icon: "Webhook", desc: "Listens for new application payload from UAG" },
      { id: "node_2", label: "GenAI Resume Extractor", type: "ai", icon: "Brain", desc: "Parses PDF/text and extracts verified skill taxonomy" },
      { id: "node_3", label: "Compatibility Matrix", type: "compute", icon: "Cpu", desc: "Calculates weighted match score vs Job Requirements" },
      { id: "node_4", label: "Threshold Filter (>= 75%)", type: "filter", icon: "Filter", desc: "Passes high-compatibility candidates directly to recruiter queue" },
      { id: "node_5", label: "Applicant Status Update", type: "action", icon: "CheckCircle", desc: "Updates database & notifies student and College TPO in real-time" },
      { id: "node_6", label: "Recruiter Notification", type: "notification", icon: "Bell", desc: "Sends instant alert to hiring manager dashboard" }
    ]
  },
  {
    id: "wf_2",
    name: "Interview Auto-Scheduler & Candidate Email Sync",
    description: "When a candidate is moved to the 'Interview' stage, automatically dispatches calendar invites, preparation guides, and AI mock questions.",
    status: "active",
    trigger: "Event: application.status_changed -> 'Interview'",
    executionsCount: 56,
    nodes: [
      { id: "node_21", label: "Status Change Listener", type: "trigger", icon: "Activity", desc: "Listens for candidate stage advancement" },
      { id: "node_22", label: "Calendar Slot Finder", type: "compute", icon: "Calendar", desc: "Matches recruiter availability with candidate preference" },
      { id: "node_23", label: "GenAI Prep Generator", type: "ai", icon: "Sparkles", desc: "Assembles custom interview prep briefing for candidate" },
      { id: "node_24", label: "Email & Notification Dispatcher", type: "action", icon: "Send", desc: "Sends formatted invitation + confirmation link" }
    ]
  },
  {
    id: "wf_3",
    name: "Campus Placement Drive Broadcast",
    description: "When a College TPO approves an On-Campus recruitment drive, dispatches automated alerts to all eligible students matching the GPA and department criteria.",
    status: "active",
    trigger: "Event: college.drive_approved",
    executionsCount: 88,
    nodes: [
      { id: "node_31", label: "Drive Approval Trigger", type: "trigger", icon: "Activity", desc: "Listens for confirmed campus drive from College TPO" },
      { id: "node_32", label: "Eligible Student Batch Query", type: "compute", icon: "Users", desc: "Filters students by collegeId, min GPA, and department" },
      { id: "node_33", label: "AI Drive Match Dispatcher", type: "notification", icon: "Send", desc: "Sends interactive drive registration invites to student dashboards" }
    ]
  }
];

export const initialAutomationLogs = [
  {
    id: "log_1",
    workflowId: "wf_1",
    workflowName: "Automated Resume Screening & AI Scoring",
    timestamp: "2026-09-02 11:30:12",
    status: "SUCCESS",
    executionTimeMs: 480,
    payload: { candidate: "Alex Rivera", job: "AI Fullstack Engineer", score: 95, college: "Stanford University", outcome: "Shortlisted for Interview" }
  },
  {
    id: "log_2",
    workflowId: "wf_1",
    workflowName: "Automated Resume Screening & AI Scoring",
    timestamp: "2026-09-02 09:01:05",
    status: "SUCCESS",
    executionTimeMs: 512,
    payload: { candidate: "Elena Rostova", job: "Cloud Data Platform Engineer", score: 98, college: "MIT", outcome: "Direct FastTrack Passed" }
  },
  {
    id: "log_3",
    workflowId: "wf_3",
    workflowName: "Campus Placement Drive Broadcast",
    timestamp: "2026-09-03 08:00:00",
    status: "SUCCESS",
    executionTimeMs: 290,
    payload: { drive: "Stripe On-Campus Drive", college: "Stanford University", eligibleCount: 24, status: "Broadcast Dispatched" }
  }
];
