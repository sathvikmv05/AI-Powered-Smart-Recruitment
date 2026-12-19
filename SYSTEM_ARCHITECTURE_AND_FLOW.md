# 🚀 Smart Hiring System: Technical Architecture, Techniques, Applications & Workflow Documentation

An enterprise-grade, full-stack recruitment ecosystem connecting **Students**, **Colleges & Training/Placement Officers (TPO)**, **Corporate Recruiters**, and **System Administrators** into an automated, AI-driven hiring platform.

---

## 📑 Table of Contents
1. [System Overview & Architecture](#1-system-overview--architecture)
2. [Complete Technology Stack & Tools](#2-complete-technology-stack--tools)
3. [Core Algorithmic Techniques & Methodologies](#3-core-algorithmic-techniques--methodologies)
   - [3.1. 60/25/15 Explainable AI Compatibility Scoring](#31-602515-explainable-ai-compatibility-scoring)
   - [3.2. Canonical Skill Taxonomy & Normalization](#32-canonical-skill-taxonomy--normalization)
   - [3.3. Document Parsing & Heuristic Extraction](#33-document-parsing--heuristic-extraction)
   - [3.4. Dual-Mode AI (Deterministic Local NLP + Gemini 1.5 Flash Fallback)](#34-dual-mode-ai-deterministic-local-nlp--gemini-15-flash-fallback)
   - [3.5. Security & Cryptographic Techniques](#35-security--cryptographic-techniques)
4. [Applications & Subsystems by User Role](#4-applications--subsystems-by-user-role)
   - [4.1. Student Career & Placement Portal](#41-student-career--placement-portal)
   - [4.2. College & TPO Institutional Placement Portal](#42-college--tpo-institutional-placement-portal)
   - [4.3. Enterprise Recruiter ATS Portal](#43-enterprise-recruiter-ats-portal)
   - [4.4. Super Admin Governance & Metric Portal](#44-super-admin-governance--metric-portal)
5. [Process Flowcharts & Architecture Diagrams](#5-process-flowcharts--architecture-diagrams)
   - [Flowchart 1: End-to-End System Architecture](#flowchart-1-end-to-end-system-architecture)
   - [Flowchart 2: AI Resume Scoring & Evaluation Pipeline (60/25/15)](#flowchart-2-ai-resume-scoring--evaluation-pipeline-602515)
   - [Flowchart 3: Application Lifecycle & Multi-Role Pipeline](#flowchart-3-application-lifecycle--multi-role-pipeline)
   - [Flowchart 4: n8n Automated Webhook Event Processing](#flowchart-4-n8n-automated-webhook-event-processing)
   - [Flowchart 5: Authentication & Zero-Trust RBAC Flow](#flowchart-5-authentication--zero-trust-rbac-flow)
6. [Database Schema & Entity Models](#6-database-schema--entity-models)

---

## 1. System Overview & Architecture

The Smart Hiring System is architected as a modern, decoupled client-server platform optimized for high availability, role-based isolation, explainable AI scoring, and enterprise workflow automation.

```mermaid
graph TB
    %% ================= PRESENTATION TIER =================
    subgraph Tier1 ["Tier 1: Client Presentation Layer (React 19 + Vite 6)"]
        direction TB
        subgraph Portals ["Unified Multi-Persona Portals"]
            P1["🎓 Student Career Portal<br/>• Resume Upload & Parsing<br/>• 60/25/15 Match Radar<br/>• 1-Click Application<br/>• 5-Stage Tracker & AI Mock Coach"]
            P2["👔 Recruiter ATS Portal<br/>• GenAI Job Requisition Creator<br/>• 1-Click Bulk Screening (Threshold)<br/>• Interactive ATS Kanban Pipeline<br/>• Interview Scheduler & Radar Card"]
            P3["🏫 College & TPO Portal<br/>• Student Eligibility Clearance<br/>• Visiting Recruiter Access<br/>• Campus Drive Scheduler<br/>• Institutional Placement Analytics"]
            P4["🛡️ Super Admin Portal<br/>• Cross-Platform Macro Metrics<br/>• Dynamic 60/25/15 Weight Sliders<br/>• User Moderation & Suspensions<br/>• n8n Workflow Visualizer & Logs"]
        end
    end

    %% ================= API GATEWAY & SECURITY TIER =================
    subgraph Tier2 ["Tier 2: Gateway & Security Layer"]
        Proxy["Vite Dev Server Proxy / Nginx Gateway<br/><code>/api/v1/*</code> Reverse Proxy (:3000 / :80)"]
        Security["Security & Authorization Guard<br/>• PyJWT HS256 Token Verification<br/>• Salted Bcrypt Hashing (12 rounds)<br/>• Role-Based Access Control (@token_required)"]
    end

    %% ================= APPLICATION LOGIC TIER =================
    subgraph Tier3 ["Tier 3: Application & Business Logic (Flask 3.1 REST API)"]
        direction TB
        subgraph Controllers ["API Blueprints"]
            B1["Auth Blueprint<br/>/api/v1/auth"]
            B2["Jobs Blueprint<br/>/api/v1/jobs"]
            B3["Applications Blueprint<br/>/api/v1/applications"]
            B4["Resumes Blueprint<br/>/api/v1/resumes"]
            B5["College Blueprint<br/>/api/v1/colleges"]
            B6["Recruiter Blueprint<br/>/api/v1/recruiters"]
            B7["Admin Blueprint<br/>/api/v1/admin"]
            B8["Webhook Gateway<br/>/api/v1/webhooks"]
        end

        subgraph CoreServices ["Specialized Domain Engines"]
            S_AI["AI Compatibility Engine (ai_matching_service.py)<br/>• 60% Essential Skills Ratio<br/>• 25% Secondary Skills Ratio<br/>• 15% Resume Baseline Quality<br/>• 100+ Canonical Synonym Taxonomy"]
            S_Parser["Document Parser Service (resume_parser_service.py)<br/>• pdfplumber PDF Stream Extractor<br/>• pdfminer.six High-Level Fallback<br/>• Regex Experience & Quality Evaluator"]
            S_Gemini["Gemini AI Service (gemini_service.py)<br/>• Google Gemini 1.5 Flash Fallback<br/>• Prompt-to-Job Requisition Engine"]
            S_Notif["Notification Service (notification_service.py)<br/>• In-App Action Alerts & Auditing<br/>• SMTP Transactional Dispatcher"]
        end
    end

    %% ================= DATA & AUTOMATION TIER =================
    subgraph Tier4 ["Tier 4: Data Storage & Workflow Tier"]
        subgraph MongoDB [("MongoDB Database Cluster (:27017)")]
            DB_Users["users (Students, TPOs, Recruiters, Admins)"]
            DB_Jobs["jobs (Requisitions & Screening Thresholds)"]
            DB_Apps["applications (Fit Scores & ATS Stages)"]
            DB_Drives["campus_drives (College Placement Drives)"]
            DB_Interviews["interviews (Schedules & Video URLs)"]
            DB_Logs["audit_logs & automation_logs"]
        end

        LocalStorage[("Local File Storage<br/>backend/uploads/resumes/")]
        N8n["⚡ n8n Workflow Engine (:5678)<br/>• HMAC Secret Authenticated Webhook<br/>• Event-driven Status Progressions<br/>• Multi-Channel Candidate Notifications"]
    end

    %% ================= INTERCONNECTS =================
    Portals -->|HTTP REST JSON| Proxy
    Proxy --> Security
    Security --> Controllers

    B4 --> S_Parser
    B3 & B6 --> S_AI
    B2 -.-> S_Gemini
    B8 <-->|X-N8N-Webhook-Secret| N8n
    
    S_Parser --> LocalStorage
    S_Parser --> S_AI
    S_AI -.-> S_Gemini

    Controllers --> DB_Users
    Controllers --> DB_Jobs
    Controllers --> DB_Apps
    Controllers --> DB_Drives
    Controllers --> DB_Interviews
    Controllers --> DB_Logs
    S_Notif --> DB_Logs
```

---

## 2. Complete Technology Stack & Tools

### Frontend Technologies
| Technology | Version | Purpose in Application |
| :--- | :--- | :--- |
| **React** | `v19.0.0` | Declarative UI framework with modern concurrent rendering and hook-based component architecture |
| **Vite** | `v6.2.0` | Ultra-fast build tool and local development server with HMR and reverse-proxying |
| **Lucide React** | `v1.16.0` | Comprehensive iconography for state indicators, badges, and action bars |
| **Canvas Confetti** | `v1.9.4` | Micro-interaction feedback for successful job applications and placed students |
| **Vanilla CSS + Glassmorphism** | Custom Design System | Ultra-modern styling featuring dynamic gradients, responsive modal overlays, and dark-mode accents |

### Backend Technologies
| Technology | Version | Purpose in Application |
| :--- | :--- | :--- |
| **Python** | `v3.10+ / v3.14` | Primary high-performance scripting and execution runtime |
| **Flask** | `v3.1.0` | Lightweight, scalable WSGI REST API framework powering modular blueprints |
| **Flask-CORS** | `v4.0.0` | Cross-Origin Resource Sharing middleware securing API calls across origins |
| **PyMongo** | `v4.6.0` | Native MongoDB driver handling connection pooling and index lifecycle |
| **PyJWT** | `v2.8.0` | JSON Web Token encoding, signing (HS256), and decoding with expiration checks |
| **Bcrypt** | `v4.1.0` | Adaptive one-way password hashing utilizing 12 rounds of cryptographic salting |
| **pdfplumber & pdfminer.six** | `>=0.10.0` | Deep PDF text and layout extraction engine without external binary dependencies |
| **Requests** | `v2.31.0` | Outbound HTTP client for webhook event dispatch to n8n |
| **Google Generative AI** | `>=0.8.0` | SDK for Google Gemini 1.5 Flash role generation and candidate analysis |
| **Gunicorn** | `v21.2.0` | Production WSGI HTTP server for multi-worker deployment |
| **Pytest** | `v8.0.0` | Automated unit and integration test runner across all backend routes |

### Infrastructure & Automation
| Tool | Configuration | Purpose |
| :--- | :--- | :--- |
| **MongoDB** | `mongodb://localhost:27017/ai_recruitment` | Primary NoSQL document database storing users, jobs, applications, and logs |
| **n8n Workflow Engine** | Port `5678` / Webhook Gateway | Low-code orchestration pipeline triggering automated screening, alerts, and emails |
| **Docker & Docker Compose** | Multi-container setup | Orchestrates Frontend (Nginx), Backend (Flask/Gunicorn), and Database (MongoDB) |
| **Nginx** | Reverse Proxy | High-concurrency reverse proxy serving production static build and proxying `/api` |

---

## 3. Core Algorithmic Techniques & Methodologies

### 3.1. 60/25/15 Explainable AI Compatibility Scoring
To ensure recruitment decisions are transparent, defensible, and non-discriminatory, the engine avoids opaque "black-box" scoring in favor of an **explainable weighted scoring algorithm**:

$$\text{Final Score} = (\text{Essential Ratio} \times W_E \times 100) + (\text{Secondary Ratio} \times W_S \times 100) + (\text{Baseline Ratio} \times W_B \times 100)$$

Where:
- $W_E = 0.60$ (Essential Skills Weight = **60%**)
- $W_S = 0.25$ (Secondary Skills Weight = **25%**)
- $W_B = 0.15$ (Resume Baseline Quality Weight = **15%**)
- $\sum W_i = 1.00$ (Validated strictly to 100% via `validate_scoring_weights()`)

#### Metric Breakdown:
1. **Essential Skills Match Ratio ($R_E$)**:
   $$R_E = \frac{|\text{Candidate Normalized Skills} \cap \text{Job Essential Skills}|}{|\text{Job Essential Skills}|}$$
2. **Secondary Skills Match Ratio ($R_S$)**:
   $$R_S = \frac{|\text{Candidate Normalized Skills} \cap \text{Job Secondary Skills}|}{|\text{Job Secondary Skills}|}$$
3. **Resume Baseline Quality Ratio ($R_B$)**:
   $$R_B = \frac{\text{Clamped Quality Score [50, 100]}}{100}$$
4. **Result Clamping & Bounding**:
   Scores are clamped between **35% and 99%** to prevent false perfection and distinguish unverified skills from absolute rejection.

#### Fit Level Categorization:
- **$\ge 85\%$**: `Strong Match` (FastTrack recommendation, Emerald badge)
- **$70\% - 84\%$**: `Good Match` (Recommend for interview, Indigo badge)
- **$55\% - 69\%$**: `Moderate Match` (Consider with portfolio review, Amber badge)
- **$< 55\%$**: `Low Match` (Hold / Suggest skill acquisition, Rose badge)

---

### 3.2. Canonical Skill Taxonomy & Normalization
Candidates frequently write varying terminology for identical competencies (e.g., `React.js`, `react`, `ReactJS`). The system uses a **Canonical Normalization Dictionary** (`SKILL_SYNONYMS`):

```python
SKILL_SYNONYMS = {
    "react": "React", "reactjs": "React", "react.js": "React",
    "k8s": "Kubernetes", "kubernetes": "Kubernetes",
    "py": "Python", "python": "Python",
    "postgres": "PostgreSQL", "postgresql": "PostgreSQL", "psql": "PostgreSQL",
    "node": "Node.js", "nodejs": "Node.js", "node.js": "Node.js",
    "ts": "TypeScript", "typescript": "TypeScript",
    "genai": "Generative AI", "llm": "LLMs", "rag": "RAG"
    # ... over 100 canonical mappings
}
```

#### Normalization Technique:
1. Regex word-boundary scanning (`\b(term)\b`) ensures substring collision safety (e.g., prevents matching "go" inside "algorithm").
2. Lowercase normalization eliminates casing discrepancies.
3. Deduplication via case-insensitive sets prevents duplicate credit for the same skill.

---

### 3.3. Document Parsing & Heuristic Extraction
When resumes are uploaded (in `.pdf` or `.txt` format):
1. **Extraction Stream**: Uses `pdfplumber` to extract clean text blocks page-by-page. If formatting anomalies occur, it seamlessly falls back to `pdfminer.six`.
2. **Deterministic Extraction**:
   - Matches skills against `SKILL_SYNONYMS` and known technology lists.
   - Computes estimated years of experience using regex indicators (`(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?experience` alongside keyword seniority flags like `senior`, `lead`, `intern`).
   - Generates an automated ATS score evaluating formatting cleanliness, skill density, and educational background.

---

### 3.4. Dual-Mode AI (Deterministic Local NLP + Gemini 1.5 Flash Fallback)
The platform is designed to run **100% offline without external dependencies** while optionally supporting cloud GenAI:

- **Local Mode (Default)**: Uses high-speed local Python string heuristics, regex taxonomy matching, and deterministic weighted matrices. Zero latency, zero API costs, zero token rate limits.
- **Gemini 1.5 Flash Mode (Cloud)**: If `GEMINI_API_KEY` is supplied in `backend/.env`:
  - Automatically analyzes unstructured resume text to extract nuanced soft skills, leadership signals, and career achievements.
  - Generates comprehensive job requisitions (including essential skills, secondary skills, requirements, and competitive salaries) from a simple recruiter natural-language prompt.

---

### 3.5. Security & Cryptographic Techniques
1. **Password Protection**: Salted Bcrypt hashing with a work factor of 12 rounds (`bcrypt.gensalt(12)`). Passwords are never stored in plain text.
2. **Stateless JWT Authorization**: HS256 algorithm generating signed tokens with configurable expiration (24 hours default).
3. **Role-Based Access Control (RBAC)**: Custom Python decorator `@token_required(allowed_roles=[...])` intercepts all protected routes, verifying the user's role claim against database records before execution.
4. **Idempotent Webhooks**: All external n8n callbacks require verification through an `X-N8N-Webhook-Secret` header and deduplicate repeat events using `idempotencyKey`.

---

## 4. Applications & Subsystems by User Role

### 4.1. 🎓 Student Career & Placement Portal
- **Profile & Resume Center**: Upload PDF resumes, view parsed ATS scores, inspect recognized skills, and edit personal links (GitHub, LinkedIn, Portfolio).
- **AI Job Explorer**: Real-time personalized job feed sorted by 60/25/15 match score. Displays radar compatibility cards with verified vs. missing skills.
- **1-Click Application**: Instantly apply to active campus and enterprise job requisitions.
- **5-Stage Application Tracker**: Visual progress tracker showing real-time state:
  $$\text{Applied} \longrightarrow \text{AI Screened} \longrightarrow \text{Shortlisted} \longrightarrow \text{Interview} \longrightarrow \text{Offered / Rejected}$$
- **AI Mock Interview Coach**: Interactive interview simulator generating tailored technical and behavioral questions matched to the student's target job requisition.

### 4.2. 🏫 College & TPO Institutional Placement Portal
- **Student Eligibility Clearance**: One-click toggling of student placement status (`Eligible`, `On Hold`, `Placed`) to prevent duplicate offers and enforce academic criteria.
- **Campus Placement Drive Scheduler**: Schedule visiting corporate recruitment drives, specify target departments (e.g., Computer Science, Data Science), and publish drives to eligible students.
- **Visiting Recruiter Management**: Approve or restrict corporate recruiter access to the college student pool.
- **Institutional Analytics**: Real-time placement percentage, average CTC package, department-wise placement metrics, and active drives.

### 4.3. 👔 Enterprise Recruiter ATS Portal
- **Job Requisition Management**: Post new openings with customizable screening thresholds, essential skills (60%), and secondary skills (25%).
- **GenAI Job Creator**: Generate full job descriptions and skill requirements with a single prompt via Gemini AI.
- **Visual ATS Pipeline**: Kanban-style candidate workflow advancing applicants across hiring stages.
- **1-Click Bulk AI Screening**: Evaluates all applicants against the requisition threshold with one click, advancing qualified candidates to `AI Screened`.
- **Candidate Scorecard & Skill Radar**: In-depth candidate evaluation modal showing breakdown of essential, secondary, and baseline contributions.
- **Interview Scheduler**: Book interview slots, set meeting links (Google Meet, Zoom), and send automated notifications.

### 4.4. 🛡️ Super Admin Governance & Metric Portal
- **Macro Platform Metrics**: Total registered students, active corporate recruiters, partner colleges, total job applications, and average match scores.
- **Scoring Weights Controller**: Real-time slider controls to fine-tune the 60/25/15 weights across the entire platform with strict 100% mathematical sum validation.
- **User Moderation & Access Control**: View complete user directory, filter by role, activate/suspend accounts, and force password resets.
- **n8n Automation Visualizer**: Monitor webhook triggers, callback deliveries, execution logs, and workflow status.
- **Security Audit Logs**: Immutable chronological audit trail recording logins, role changes, privilege elevations, and job postings.

---

## 5. Process Flowcharts & Architecture Diagrams

### Flowchart 1: End-to-End System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Presentation Tier (React 19 + Vite 6)"]
        UI_Student["Student Portal<br/>- Resume Upload<br/>- Match Radar<br/>- 1-Click Apply<br/>- Mock Interview"]
        UI_College["College / TPO Portal<br/>- Eligibility Toggle<br/>- Drive Scheduler<br/>- Placement Stats"]
        UI_Recruiter["Recruiter ATS Portal<br/>- Job Postings<br/>- AI Bulk Screen<br/>- Candidate Radar<br/>- Interview Schedule"]
        UI_Admin["Super Admin Portal<br/>- Platform Metrics<br/>- Weight Tuning (60/25/15)<br/>- Audit Logs & Moderation"]
    end

    subgraph Gateway ["Reverse Proxy & Gateway"]
        ViteProxy["Vite Dev Server / Nginx Reverse Proxy<br/>Port 3000 / Port 80"]
        AuthGuard["JWT Bearer Token Guard<br/>HS256 Verification & RBAC Check"]
    end

    subgraph BackendAPI ["Application & Business Logic (Flask 3.1)"]
        AuthService["Auth & Security Engine<br/>Bcrypt (12 Rounds) + PyJWT"]
        ResumeService["Resume Parsing Service<br/>pdfplumber / pdfminer.six"]
        MatchingEngine["AI Compatibility Engine<br/>60/25/15 Weighted Scoring + Normalizer"]
        JobsService["Jobs & Applications Engine<br/>Status Pipeline & Drives"]
        WebhookGateway["Webhook & Event Dispatcher<br/>Secret & Idempotency Check"]
    end

    subgraph DataStorage ["Data Storage & External Services"]
        MongoDB[("MongoDB Database<br/>- users & resumes<br/>- jobs & applications<br/>- drives & audits")]
        GeminiAPI["Optional Google Gemini 1.5 Flash<br/>- Deep Resume Analysis<br/>- Job Requisition Generation"]
        N8nEngine["n8n Workflow Engine<br/>- Event Processing<br/>- Email Notifications"]
    end

    UI_Student -->|REST / API Calls| ViteProxy
    UI_College -->|REST / API Calls| ViteProxy
    UI_Recruiter -->|REST / API Calls| ViteProxy
    UI_Admin -->|REST / API Calls| ViteProxy

    ViteProxy --> AuthGuard
    AuthGuard --> AuthService
    AuthGuard --> ResumeService
    AuthGuard --> MatchingEngine
    AuthGuard --> JobsService
    AuthGuard --> WebhookGateway

    ResumeService -->|Extract Text & Skills| MatchingEngine
    MatchingEngine -->|Evaluate Fit Score| JobsService
    JobsService -->|CRUD Operations| MongoDB
    AuthService -->|User Credential Check| MongoDB
    MatchingEngine -.->|Optional GenAI Fallback| GeminiAPI
    WebhookGateway <-->|Inbound / Outbound Webhook| N8nEngine
```

---

### Flowchart 2: AI Resume Scoring & Evaluation Pipeline (60/25/15)

```mermaid
flowchart TD
    Start([Resume File Upload: PDF / TXT]) --> CheckFormat{File Extension?}
    
    CheckFormat -->|PDF| PDFParse[pdfplumber Text Extraction]
    PDFParse -->|Success?| CheckExtract{Text Length > 20?}
    PDFParse -->|Error| FallbackPDF[pdfminer.six High-Level Extractor]
    FallbackPDF --> CheckExtract
    CheckFormat -->|TXT| TXTParse[Plain Text UTF-8 Read]
    TXTParse --> CheckExtract
    
    CheckExtract -->|No| DefaultProfile[Default Baseline Profile<br/>Score: 70, Generic Skills]
    CheckExtract -->|Yes| Normalize[Text Lowercase & Cleaning]
    
    Normalize --> SkillMatch[Taxonomy Normalization<br/>Scan SKILL_SYNONYMS & ALL_KNOWN_SKILLS]
    SkillMatch --> DedupeSkills[Deduplicate into Canonical Skill List]
    
    DedupeSkills --> LoadJob[Load Job Requisition Requirements]
    LoadJob --> SplitSkills[Identify Job Skills<br/>- Essential Skills<br/>- Secondary Skills]
    
    SplitSkills --> CompareEssential[Calculate Essential Match Ratio<br/>Matched Essential / Total Essential]
    SplitSkills --> CompareSecondary[Calculate Secondary Match Ratio<br/>Matched Secondary / Total Secondary]
    
    CompareEssential --> CalcEssentialWeight[Essential Contribution<br/>Ratio × 60%]
    CompareSecondary --> CalcSecondaryWeight[Secondary Contribution<br/>Ratio × 25%]
    
    Normalize --> EvalQuality[Calculate Resume Baseline Quality Score<br/>Clamped between 50 and 100]
    EvalQuality --> CalcQualityWeight[Baseline Contribution<br/>Quality% × 15%]
    
    CalcEssentialWeight & CalcSecondaryWeight & CalcQualityWeight --> SumWeights[Sum Weighted Contributions<br/>Essential + Secondary + Baseline]
    
    SumWeights --> ClampFinal[Clamp Final Score to Range [35, 99]]
    
    ClampFinal --> CheckThreshold{Score >= Job Threshold?}
    
    CheckThreshold -->|Score >= 85%| FitStrong["Strong Match (FastTrack)<br/>Badge: Emerald (#10b981)"]
    CheckThreshold -->|70% <= Score < 85%| FitGood["Good Match (Recommend)<br/>Badge: Indigo (#6366f1)"]
    CheckThreshold -->|55% <= Score < 70%| FitMod["Moderate Match (Consider)<br/>Badge: Amber (#f59e0b)"]
    CheckThreshold -->|Score < 55%| FitLow["Low Match (Hold)<br/>Badge: Rose (#ef4444)"]
    
    FitStrong & FitGood & FitMod & FitLow --> GenReport[Generate Explainable Candidate Scorecard<br/>Matched Skills, Missing Skills, Recommendation]
    GenReport --> End([Store in MongoDB & Return Response])
```

---

### Flowchart 3: Application Lifecycle & Multi-Role Pipeline

```mermaid
stateDiagram-v2
    [*] --> Applied: Student Applies via 1-Click Apply
    
    state Applied {
        [*] --> InitialSubmission
        InitialSubmission --> ResumeParsed: Background 60/25/15 AI Scoring
    }

    Applied --> AIScreened: Automated Screening (Score >= Threshold)
    Applied --> UnderReview: Manual Recruiter Review (Score < Threshold)
    
    state AIScreened {
        [*] --> FastTracked: Score >= 85%
        [*] --> Qualified: Score >= Threshold
    }
    
    AIScreened --> Shortlisted: Recruiter Accepts Candidate
    UnderReview --> Shortlisted: Recruiter Manually Overrides & Accepts
    UnderReview --> Rejected: Recruiter Disqualifies
    AIScreened --> Rejected: Bulk Disqualification
    
    Shortlisted --> Interview: Recruiter Schedules Interview
    
    state Interview {
        [*] --> InviteDispatched: Calendar & Meeting Link Sent
        InviteDispatched --> Completed: Technical / Cultural Round Held
    }
    
    Interview --> Offered: Recruiter Extends Job Offer
    Interview --> Rejected: Candidate Not Selected Post-Interview
    
    state Offered {
        [*] --> OfferExtended
        OfferExtended --> Placed: Student Accepts & TPO Clears
    }
    
    Placed --> [*]: TPO Marks Placed (Locked from Further Campus Drives)
    Rejected --> [*]: Feedback Stored in Candidate History
```

---

### Flowchart 4: n8n Automated Webhook Event Processing

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter as Corporate Recruiter
    participant Frontend as React ATS Portal
    participant Backend as Flask API Server
    participant n8n as n8n Workflow Gateway
    participant DB as MongoDB Cluster
    actor Student as Student Candidate

    Recruiter->>Frontend: Click "1-Click Bulk Screen"
    Frontend->>Backend: POST /api/v1/recruiters/bulk-screen
    Backend->>Backend: Filter applications meeting threshold
    Backend->>n8n: POST /recruitment-events (Webhook Trigger)
    Note over Backend,n8n: Headers: X-N8N-Webhook-Secret & Payload
    
    n8n->>n8n: Node 1: Verify Webhook Secret Token
    alt Secret Invalid
        n8n-->>Backend: 401 Unauthorized (Event Aborted)
    else Secret Valid
        n8n->>n8n: Node 2: Extract Resume Text & Normalize Skills
        n8n->>n8n: Node 3: Compute Compatibility Matrix (60/25/15)
        n8n->>n8n: Node 4: Apply Threshold Filter (>= 75%)
        
        alt Meets Threshold
            n8n->>Backend: POST /api/v1/webhooks/n8n/callback (Update to AI_SCREENED)
            Backend->>DB: Update application status in MongoDB
            Backend->>DB: Insert log into automation_logs collection
            n8n->>Student: Send Automated Email Notification (Interview Prep)
        else Below Threshold
            n8n->>Backend: POST /api/v1/webhooks/n8n/callback (Flag as REVIEW_NEEDED)
            Backend->>DB: Update status & log event
        end
        n8n-->>Backend: 200 OK (Workflow Execution Finished)
    end
    
    Backend-->>Frontend: Return updated candidates summary
    Frontend-->>Recruiter: Update ATS Pipeline UI with animations
```

---

### Flowchart 5: Authentication & Zero-Trust RBAC Flow

```mermaid
flowchart TD
    User([User Request / Login]) --> HasToken{Bearer Token Provided?}
    
    HasToken -->|No| IsAuthRoute{Route = /login or /register?}
    IsAuthRoute -->|Yes| LoginProc[Extract Email & Password]
    IsAuthRoute -->|No| Reject401[401 Unauthorized: Bearer Token Missing]
    
    LoginProc --> FindUser[Find User in MongoDB by Email]
    FindUser --> UserExists{User Exists & Active?}
    UserExists -->|No| RejectLogin[401 Invalid Credentials]
    UserExists -->|Yes| CheckPassword[Verify Bcrypt Hash: bcrypt.checkpw]
    
    CheckPassword --> PwdMatches{Password Correct?}
    PwdMatches -->|No| RejectLogin
    PwdMatches -->|Yes| GenJWT[Generate JWT Token<br/>- Payload: userId, role, email, exp: 24h<br/>- Signed via Secret: HS256]
    GenJWT --> ReturnToken[200 OK: Return Token & User Profile]
    
    HasToken -->|Yes| VerifySig[Verify JWT Signature via Secret Key]
    VerifySig --> TokenValid{Token Valid & Not Expired?}
    TokenValid -->|No| Expired401[401 Unauthorized: Invalid or Expired Token]
    TokenValid -->|Yes| ExtractClaims[Extract userId & role Claims]
    
    ExtractClaims --> CheckRBAC{Role in Route allowed_roles?}
    CheckRBAC -->|No| Forbidden403[403 Forbidden: Insufficient Permissions for this Portal]
    CheckRBAC -->|Yes| CheckSuspended{User Suspended by Admin?}
    CheckSuspended -->|Yes| AccountBlocked[403 Account Suspended]
    CheckSuspended -->|No| ExecHandler[Execute Controller Handler]
    
    ExecHandler --> ReturnResult([200 / 201 Success Response])
```

---

## 6. Database Schema & Entity Models

The MongoDB database (`ai_recruitment`) contains 7 optimized collections with automatic compound indexing:

### 1. `users` Collection
Stores authentication credentials, persona profiles, and role data.
```json
{
  "_id": "ObjectId('...')",
  "email": "alex.rivera@stanford.edu",
  "password": "$2b$12$eXampLeSalTedBcryptHash...",
  "role": "student", // Options: "student", "recruiter", "college", "admin"
  "name": "Alex Rivera",
  "collegeId": "col_1",
  "collegeName": "Stanford University",
  "department": "Computer Science",
  "graduationYear": 2026,
  "cgpa": 3.88,
  "eligibilityStatus": "Eligible", // Options: "Eligible", "On Hold", "Placed"
  "skills": ["React", "TypeScript", "Python", "Docker", "Node.js"],
  "resumeScore": 92,
  "resumeUrl": "uploads/resumes/alex_rivera_resume.pdf",
  "createdAt": "2026-08-15 10:00:00"
}
```

### 2. `jobs` Collection
Stores job listings created by enterprise recruiters.
```json
{
  "_id": "ObjectId('...')",
  "title": "AI Fullstack Engineer (Early Career)",
  "company": "Stripe",
  "recruiterId": "rec_1",
  "recruiterName": "Sarah Chen",
  "location": "San Francisco, CA / Remote",
  "salary": "$145,000 - $175,000 + Equity",
  "type": "Full-Time",
  "experienceLevel": "Entry / Early Career (0-2 Yrs)",
  "essentialSkills": ["React", "TypeScript", "Python", "Node.js"],
  "secondarySkills": ["FastAPI", "Docker", "PostgreSQL", "PyTorch"],
  "screeningThreshold": 75,
  "approvedColleges": ["col_1", "col_2"],
  "status": "active", // Options: "active", "closed", "flagged"
  "applicantsCount": 18,
  "postedDate": "2026-08-28"
}
```

### 3. `applications` Collection
Stores student job applications, interview timelines, and compatibility breakdowns.
```json
{
  "_id": "ObjectId('...')",
  "jobId": "job_1",
  "studentId": "student_1",
  "studentName": "Alex Rivera",
  "collegeId": "col_1",
  "status": "applied", // Options: "applied", "ai_screened", "shortlisted", "interview", "offered", "rejected"
  "fitScore": 91,
  "fitLevel": "Strong Match",
  "scorecard": {
    "essentialMatchRatio": 1.0,
    "secondaryMatchRatio": 0.75,
    "essentialContribution": 60.0,
    "secondaryContribution": 18.75,
    "baselineContribution": 13.8,
    "essentialMatched": ["React", "TypeScript", "Python", "Node.js"],
    "essentialMissing": [],
    "secondaryMatched": ["Docker", "PostgreSQL", "FastAPI"],
    "secondaryMissing": ["PyTorch"]
  },
  "appliedDate": "2026-09-02",
  "updatedDate": "2026-09-02"
}
```

### 4. `campus_drives` Collection
Campus placement drives coordinated between colleges and visiting corporate recruiters.
```json
{
  "_id": "ObjectId('...')",
  "collegeId": "col_1",
  "recruiterId": "rec_1",
  "companyName": "Stripe",
  "driveDate": "2026-10-18",
  "targetDepartments": ["Computer Science", "Information Systems"],
  "minimumCgpa": 3.5,
  "status": "confirmed" // Options: "draft", "confirmed", "completed"
}
```

### 5. `interviews` Collection
Scheduled interview slots with meeting URLs and candidate feedback.
```json
{
  "_id": "ObjectId('...')",
  "applicationId": "app_1",
  "studentId": "student_1",
  "recruiterId": "rec_1",
  "scheduledTime": "2026-10-10 14:00:00",
  "meetingLink": "https://meet.google.com/abc-defg-hij",
  "round": "Technical Assessment",
  "status": "scheduled"
}
```

### 6. `audit_logs` & `automation_logs` Collections
Immutable tracking for security compliance, n8n webhook deliveries, and administrative governance.

---

## 7. How to Execute & Verify the Entire Platform

### 1. Launch Services
Ensure MongoDB is running, then launch the backend and frontend dev servers:
```powershell
# 1. Start Flask API Backend (Port 5000)
python backend/run.py

# 2. Start Vite React Frontend (Port 3000)
npm run dev
```

### 2. Verify System Endpoints
```powershell
# Verify Backend API health
Invoke-RestMethod -Uri "http://localhost:5000/api"

# Verify Frontend proxy connection to backend
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/jobs"
```

### 3. Run Automated Pytest Suite
```powershell
python -m pytest backend/tests -v
```

All 5 multi-role portals are fully operational and accessible at **[http://localhost:3000](http://localhost:3000)**.
