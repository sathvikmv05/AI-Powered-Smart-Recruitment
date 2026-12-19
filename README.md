# 🚀 Smart Hire AI: AI-Powered Candidate Verification, Career Readiness & Explainable Recruitment Platform

**Smart Hire AI** is a production-oriented, enterprise-grade talent verification, career readiness, and recruitment platform connecting **Students**, **Enterprise Recruiters**, **College Placement Cells (TPO)**, and **Administrators** into an evidence-based, explainable ecosystem.

Unlike traditional platforms that rely purely on self-reported resume claims and black-box matching algorithms, **Smart Hire AI** closes the loop with verifiable evidence:

```text
Candidate Profile ➔ Resume Analysis ➔ GitHub Evidence ➔ Career Readiness ➔ Skill Gap Analysis ➔ Learning Roadmap ➔ Practical Assessment Sandbox ➔ AI Mock Interview ➔ 5-Pillar Explainable Matching ➔ Recruiter Human Review & Feedback ➔ College Placement Analytics
```

---

## 🌟 Architecture Overview

```text
                         ┌────────────────────────────────────────┐
                         │   React 19 + Vite 6 Frontend (SPA)     │
                         │   - Student Onboarding & Career Portal │
                         │   - Recruiter Evidence-Based ATS       │
                         │   - College Placement Analytics Hub    │
                         │   - Super Admin & Automation Gateway  │
                         └──────────────────┬─────────────────────┘
                                            │
                                  JWT Bearer Authentication
                                            │
                         ┌──────────────────▼─────────────────────┐
                         │       Flask 3.1 REST API Service       │
                         │  - Auth & Strict RBAC Decorators       │
                         │  - Resume Extraction Engine            │
                         │  - GitHub Evidence Engine              │
                         │  - Career Readiness Engine             │
                         │  - Isolated Code Execution Sandbox     │
                         │  - AI Mock Interview Simulator         │
                         │  - Explainable Job Matcher             │
                         │  - Transactional Notification System   │
                         └───────────┬────────────────┬───────────┘
                                     │                │
                    ┌────────────────▼──┐   ┌─────────▼────────────────┐
                    │  MongoDB Database  │   │  External Integrations  │
                    │  - users & profiles│   │  - GitHub REST API      │
                    │  - evidence reports │   │  - Google Gemini       │
                    │  - readiness data   │   │  - Resend / SMTP       │
                    │  - assessments      │   │  - n8n Webhook Gateway │
                    │  - jobs & apps      │   │                        │
                    └────────────────────┘   └────────────────────────┘
```

---

## 👥 Four Interconnected Role Portals

Smart Hire AI supports four interconnected roles:

| Role | Primary Capabilities |
|---|---|
| 🎓 **Student** | 7-step onboarding, resume upload and extraction correction, GitHub project verification, career readiness evaluation, skill gap roadmaps, coding sandbox, AI mock interviews, explainable job matching and application tracking. |
| 👔 **Recruiter** | Job requisitions, AI job descriptions, candidate evidence dossiers, explainable match scores, GitHub verification, applicant tracking, interview scheduling and candidate feedback. |
| 🏫 **College / TPO** | Department-level readiness distribution, student clearance, skill gap heatmaps, campus recruitment coordination, placement analytics and report exports. |
| 🛡️ **Super Admin** | Platform health monitoring, user moderation, AI scoring configuration, workflow visualization, email delivery audits and security monitoring. |

### Demo Accounts

Demo accounts can be configured locally using the project's seed-data setup.

**Important:** Do not publish demo passwords, API keys, database credentials or production secrets. Use separate credentials for local testing and production.

---

## 🎯 10 Core Architectural Pillars

### 1. 7-Step Student Onboarding & Profile Builder

- Guided journey: Account Information ➔ Personal Profile ➔ Professional Links ➔ Skills Inventory ➔ Resume Upload & Preview ➔ Project Portfolio ➔ Confirmation & Verification.
- Local draft persistence helps candidates retain progress when refreshing the browser.

### 2. Resume Processing & Extraction Engine

- Processes PDF documents on the backend using `pdfplumber`.
- Extracts contact information, education, skills, frameworks, databases and work history.
- Human-in-the-loop review allows candidates to correct extracted information.

### 3. GitHub Project Verification Engine

- Candidate-authorized integration using the GitHub REST API.
- Repository inspection includes language composition, dependency manifests, README quality, automated test detection and contribution notes.
- Findings are categorized transparently:
  1. `Supported by available evidence`
  2. `Not demonstrated by available evidence`
  3. `Requires manual review`

### 4. Career Readiness Engine (7 Target Roles)

Evaluates candidates against seven competency frameworks:

1. Software Developer
2. Full Stack Developer
3. Data Analyst
4. AI/ML Engineer
5. Python Developer
6. Java Developer
7. Cybersecurity Analyst

- Deterministic scoring combines candidate declarations, resume extraction, GitHub evidence and assessment scores.
- Missing assessments are marked `Not Assessed` rather than automatically treated as zero.

### 5. Skill Gap Analyzer & Personalized Learning Roadmaps

- Compares assessed competencies against role benchmarks.
- Identifies skill gaps as `High`, `Medium` or `None`.
- Generates week-by-week learning roadmaps with topics, practical assignments and progress tracking.

### 6. Sandboxed Coding Assessments

- Practical coding challenges covering easy, medium and hard algorithmic problems.
- Candidate submissions run in isolated subprocesses.
- The execution environment uses restricted environment variables, temporary directory isolation and a strict 4-second wall-clock timeout.

### 7. AI Mock Interview Simulator

Supports six interview categories:

- Technical
- HR / Behavioral
- Resume-Based
- Project-Based
- Role-Specific
- Coding Explanation

Responses are evaluated using a four-pillar rubric:

1. Technical Correctness
2. Conceptual Depth
3. Problem-Solving Approach
4. Communication Clarity

Provides constructive feedback, strengths and targeted improvement suggestions.

### 8. 5-Pillar Explainable Job Matching

Matches candidates to job requisitions using configurable weights:

| Matching Pillar | Weight |
|---|---:|
| Technical Skill Evidence | 30% |
| Project Evidence / GitHub AST | 25% |
| Coding Assessment Performance | 20% |
| Education & Eligibility Benchmark | 10% |
| Relevant Experience & Certifications | 15% |
| **Total** | **100%** |

Candidate cards reveal the mathematical breakdown, supporting evidence and missing qualifications.

### 9. Recruiter Evidence-Backed ATS & Feedback

- Recruiters review candidate evidence before making hiring decisions.
- Access to GitHub inspection results, coding test scores and interview performance.
- Structured qualitative feedback supports candidate development.

### 10. College Placement Analytics & Skill Gap Heatmaps

- Department-wise career readiness distribution.
- Student readiness and placement progress monitoring.
- Institutional skill gap heatmaps.
- Training recommendations based on identified skill gaps.

---

## 📡 API Endpoint Reference

### Authentication & Profiles

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register Student, Recruiter or College |
| POST | `/api/v1/auth/login` | Public | Authenticate and receive JWT |
| GET | `/api/v1/auth/me` | Bearer Token | Retrieve authenticated profile |
| POST | `/api/v1/auth/forgot-password` | Public | Request password recovery |
| POST | `/api/v1/auth/reset-password` | Public | Reset password |
| POST | `/api/v1/auth/verify-email` | Public / Token | Confirm email |
| POST | `/api/v1/student/onboarding` | Student | Save onboarding data |
| GET | `/api/v1/student/profile` | Student | Retrieve student profile |
| GET | `/api/v1/student/feedback` | Student | Retrieve recruiter feedback |
| GET | `/api/v1/student/emails` | Student | Retrieve recruiter communications |
| POST | `/api/v1/student/communication/opt-out` | Student | Opt out of communications |
| POST | `/api/v1/student/communication/report` | Student | Report inappropriate communications |

### Resume & Verification

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/resumes/upload` | Bearer Token | Upload PDF resume |
| GET | `/api/v1/resumes/latest` | Bearer Token | Retrieve latest resume |
| PUT | `/api/v1/resumes/extracted-data` | Bearer Token | Correct extracted resume fields |

### GitHub Project Verification

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/github/connect` | Student | Connect GitHub account |
| GET | `/api/v1/github/status` | Student | Check GitHub connection |
| GET | `/api/v1/github/repositories` | Student | Retrieve repositories |
| POST | `/api/v1/github/analyze` | Student | Analyze selected repository |
| GET | `/api/v1/github/evidence` | Student | Retrieve evidence reports |

### Career Readiness & Learning

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/readiness/roles` | Public / Token | List target career roles |
| GET | `/api/v1/readiness` | Student | Retrieve readiness report |
| POST | `/api/v1/readiness/evaluate` | Student | Evaluate career readiness |
| GET | `/api/v1/roadmap` | Student | Retrieve learning roadmap |
| POST | `/api/v1/roadmap/generate` | Student | Generate learning roadmap |
| PUT | `/api/v1/roadmap/progress` | Student | Update roadmap progress |

### Coding Assessments & Mock Interviews

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/assessments/problems` | Student | List coding problems |
| POST | `/api/v1/assessments/submit` | Student | Submit coding solution |
| GET | `/api/v1/assessments/history` | Student | Retrieve assessment history |
| POST | `/api/v1/interviews/start` | Student | Start mock interview |
| POST | `/api/v1/interviews/submit-answer` | Student | Submit interview answer |

### Recruitment & Email Communication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/jobs` | Public / Token | List active jobs |
| POST | `/api/v1/jobs` | Recruiter, Admin | Create job requisition |
| POST | `/api/v1/jobs/:id/apply` | Student | Apply for a job |
| GET | `/api/v1/jobs/recommendations` | Student | Get matched jobs |
| GET | `/api/v1/recruiters/candidate/:id` | Recruiter, Admin | View candidate dossier |
| POST | `/api/v1/recruiters/feedback` | Recruiter, Admin | Submit candidate feedback |
| POST | `/api/v1/recruiters/emails/send` | Recruiter, Admin | Send recruiter emails |
| GET | `/api/v1/recruiters/emails/history` | Recruiter, Admin | View email history |
| POST | `/api/v1/recruiters/emails/:id/retry` | Recruiter, Admin | Retry eligible failed emails |
| GET | `/api/v1/recruiters/email-templates` | Recruiter, Admin | List email templates |
| POST | `/api/v1/recruiters/email-templates` | Recruiter, Admin | Create email template |

### College Intelligence & Placement

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/colleges/:id/analytics` | College, Admin | Retrieve college analytics |
| GET | `/api/v1/colleges/:id/skill-gaps` | College, Admin | Retrieve skill gap heatmap |
| GET | `/api/v1/colleges/:id/reports/export` | College, Admin | Export placement reports |

---

## 💻 Quickstart & Setup Guide

### 1. Prerequisites

Install the following software:

- **Node.js** v18 or later
- **npm**
- **Python** v3.10 or later
- **MongoDB** local installation or MongoDB Atlas account
- **Git**

### 2. Clone the Repository

```bash
git clone https://github.com/sathvikmv05/AI-Powered-Smart-Recruitment.git
cd AI-Powered-Smart-Recruitment
```

### 3. Backend Setup

Install Python dependencies:

```bash
python -m pip install -r backend/requirements.txt
```

Configure environment variables:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your local configuration.

Configure the required database connection and application secrets before starting the backend.

Seed initial demo data:

```bash
python -m backend.seed_data
```

Start the Flask backend:

```bash
python backend/run.py
```

The backend runs on port `5000` by default.

### 4. Frontend Setup

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Build the frontend for production:

```bash
npm run build
```

### 5. Running Automated Tests

Run backend tests:

```bash
python -m pytest backend/tests -v
```

---

## 🐳 Docker Setup

The project includes Docker configuration files for containerized development and deployment.

Build and start the services:

```bash
docker compose up --build
```

Stop the services:

```bash
docker compose down
```

**Security note:** Configure Docker environment variables using secure local environment files or deployment secrets. Do not publish production credentials or hardcoded secrets.

---

## 🔐 Security & Privacy Architecture

Smart Hire AI includes several security-oriented features:

- **JWT Authorization:** HS256 token validation and server-side identity verification.
- **Role Isolation:** Access control for Student, Recruiter, College and Super Admin roles.
- **Sandboxed Code Execution:** Restricted subprocess execution with a time limit.
- **File Validation:** PDF file validation and upload size restrictions.
- **Audit Logging:** Records important authentication, profile and administrative events.
- **Environment Configuration:** Sensitive values are configured through environment variables rather than committed source files.

### Secret Management

Never commit the following files or values:

- `.env`
- Database connection strings containing credentials
- JWT signing secrets
- Gemini API keys
- GitHub access tokens
- SMTP or email provider credentials
- Webhook secrets

The local environment file should remain private.

Use `.env.example` to document required environment variable names without including real credentials.

---

## ☁️ Deployment

The repository includes deployment configuration for:

- **Render:** Flask backend and static frontend hosting.
- **Vercel:** Frontend hosting configuration.
- **MongoDB Atlas:** Cloud database hosting.
- **Docker:** Containerized application deployment.

Before deployment:

1. Configure MongoDB Atlas.
2. Set production environment variables in your hosting provider.
3. Generate unique, strong production secrets.
4. Configure allowed frontend origins.
5. Configure API URLs and frontend routing.
6. Test the backend and frontend independently.
7. Verify that no local secrets or log files are committed.

---

## 📁 Project Structure

```text
AI-Powered-Smart-Recruitment/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── run.py
│   ├── wsgi.py
│   ├── requirements.txt
│   ├── .env.example
│   └── ...
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── assets/
│   └── ...
│
├── public/
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── render.yaml
├── package.json
├── .gitignore
└── README.md
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 6, JavaScript |
| Backend | Python, Flask 3.1 |
| Database | MongoDB, PyMongo |
| Authentication | JWT, bcrypt, RBAC |
| Resume Processing | pdfplumber |
| AI Integration | Google Gemini |
| GitHub Integration | GitHub REST API |
| Email | Resend, SMTP |
| Automation | n8n |
| Deployment | Render, Vercel, Docker |
| Testing | pytest |

---

## 📄 License

This project is licensed under the MIT License.

---

**Smart Hire AI — Building a transparent, evidence-based and career-ready recruitment ecosystem.**