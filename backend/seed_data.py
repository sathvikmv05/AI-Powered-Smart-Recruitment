"""
Seed Database Script
Populates MongoDB with rich, verified demo datasets for all 4 roles:
Students, Colleges, Recruiters, and Admins.
"""

import os
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv

from backend.database import get_db, init_db
from backend.security import hash_password

def seed_all():
    # Load backend/.env explicitly so this script works when run directly.
    env_path = Path(__file__).resolve().parent / ".env"
    load_dotenv(env_path)

    # Validate the seed password before touching the database.
    seed_password = os.getenv("SEED_DEFAULT_PASSWORD")
    if not seed_password:
        raise RuntimeError(
            "SEED_DEFAULT_PASSWORD is not configured in backend/.env."
        )

    default_hashed = hash_password(seed_password)

    init_db()
    db = get_db()
    
    print("Clearing existing collections for fresh seed...")
    db.users.delete_many({})
    db.jobs.delete_many({})
    db.applications.delete_many({})
    db.campus_drives.delete_many({})
    db.interviews.delete_many({})
    db.automation_logs.delete_many({})
    db.audit_logs.delete_many({})
    
    
    # ── 1. Users (Students, Colleges, Recruiters, Admin) ──────────────────────
    users = [
        # Student 1 (Alex Rivera)
        {
            "id": "stu_1",
            "name": "Alex Rivera",
            "email": "alex.rivera@stanford.edu",
            "password": default_hashed,
            "role": "student",
            "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "onboarding_completed": True,
            "eligibilityCleared": True,
            "placementStatus": "In Process",
            "placedCompany": None,
            "headline": "Computer Science Senior @ Stanford | AI & Fullstack Developer",
            "university": "Stanford University",
            "degree": "B.S. Computer Science",
            "graduationYear": "2026",
            "gpa": "3.92",
            "location": "San Francisco, CA (Open to Remote)",
            "bio": "Passionate about building scalable AI-integrated web applications, transformer-based agents, and reactive frontends.",
            "experienceYears": 2,
            "education": {
                "degree": "B.S. Computer Science",
                "university": "Stanford University",
                "gpa": "3.92",
                "graduationYear": "2026",
                "tier": "Tier-1 Global Top"
            },
            "skills": [
                "React", "TypeScript", "Python", "PyTorch", "Node.js",
                "Next.js", "TailwindCSS", "PostgreSQL", "Docker", "FastAPI", "GraphQL"
            ],
            "resumeScore": 94,
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-08-20 10:00:00"
        },
        # Student 2 (Elena Rostova)
        {
            "id": "stu_2",
            "name": "Elena Rostova",
            "email": "elena.r@mit.edu",
            "password": default_hashed,
            "role": "student",
            "avatar": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_2",
            "collegeName": "Massachusetts Institute of Technology",
            "onboarding_completed": True,
            "eligibilityCleared": True,
            "placementStatus": "Placed",
            "placedCompany": "Google DeepMind ($185,000)",
            "headline": "Data Science & Cloud Architect Graduate Student @ MIT",
            "university": "Massachusetts Institute of Technology",
            "degree": "M.S. Data Science & Engineering",
            "graduationYear": "2026",
            "gpa": "3.96",
            "location": "Cambridge, MA",
            "bio": "Specializing in Large Scale Data Pipelines, Spark, Distributed AI Training, and AWS Cloud Engineering.",
            "experienceYears": 4,
            "education": {
                "degree": "M.S. Data Science & Engineering",
                "university": "Massachusetts Institute of Technology",
                "gpa": "3.96",
                "graduationYear": "2026",
                "tier": "Tier-1 Global Top"
            },
            "skills": ["Python", "AWS", "Spark", "Kubernetes", "PostgreSQL", "Snowflake", "Terraform", "Docker", "PyTorch"],
            "resumeScore": 96,
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-08-21 11:30:00"
        },
        # Student 3 (David Kim)
        {
            "id": "stu_3",
            "name": "David Kim",
            "email": "david.kim@stanford.edu",
            "password": default_hashed,
            "role": "student",
            "avatar": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "onboarding_completed": True,
            "eligibilityCleared": True,
            "placementStatus": "Eligible",
            "placedCompany": None,
            "headline": "Frontend & UI/UX Specialist @ Stanford",
            "university": "Stanford University",
            "degree": "B.S. Symbolic Systems & Computer Science",
            "graduationYear": "2026",
            "gpa": "3.85",
            "location": "Palo Alto, CA",
            "bio": "Passionate about crafting pixel-perfect, high-performance user interfaces with Three.js, WebGL, and React.",
            "experienceYears": 1,
            "education": {
                "degree": "B.S. Symbolic Systems & Computer Science",
                "university": "Stanford University",
                "gpa": "3.85",
                "graduationYear": "2026",
                "tier": "Tier-1 Global Top"
            },
            "skills": ["React", "Vue.js", "TypeScript", "Figma", "CSS3", "Three.js", "TailwindCSS", "Next.js"],
            "resumeScore": 89,
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-08-22 09:15:00"
        },
        # College TPO 1 (Dr. Amanda Foster - Stanford)
        {
            "id": "col_1",
            "name": "Dr. Amanda Foster",
            "email": "tpo@stanford.edu",
            "password": default_hashed,
            "role": "college",
            "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "headTitle": "Dean of Placement & Corporate Relations",
            "department": "Career Development & Corporate Relations Cell",
            "location": "Stanford, CA",
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-08-01 08:00:00"
        },
        # Recruiter 1 (Sarah Chen - Stripe)
        {
            "id": "rec_1",
            "name": "Sarah Chen",
            "email": "sarah.chen@stripe.com",
            "password": default_hashed,
            "role": "recruiter",
            "company": "Stripe",
            "avatar": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
            "title": "Lead Technical Recruiter",
            "hiringTeam": "Global Infrastructure & Platform Engineering",
            "collegePartnerships": [
                {"collegeId": "col_1", "collegeName": "Stanford University", "status": "Approved", "driveApproved": True},
                {"collegeId": "col_2", "collegeName": "MIT", "status": "Approved", "driveApproved": True}
            ],
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-08-05 09:00:00"
        },
        # Recruiter 2 (Marcus Brody - OpenAI)
        {
            "id": "rec_2",
            "name": "Marcus Brody",
            "email": "m.brody@openai.com",
            "password": default_hashed,
            "role": "recruiter",
            "company": "OpenAI",
            "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            "title": "Head of University & Early Career Talent",
            "hiringTeam": "Applied AI & Developer Ecosystem",
            "collegePartnerships": [
                {"collegeId": "col_1", "collegeName": "Stanford University", "status": "Approved", "driveApproved": True},
                {"collegeId": "col_2", "collegeName": "MIT", "status": "Pending Approval", "driveApproved": False}
            ],
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-08-06 10:00:00"
        },
        # Super Admin (Dr. Jonathan Vance)
        {
            "id": "admin_1",
            "name": "Dr. Jonathan Vance",
            "email": "admin.vance@smarthire.org",
            "password": default_hashed,
            "role": "admin",
            "avatar": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
            "title": "Chief Academic & Hiring System Administrator",
            "permissions": ["ALL_ACCESS", "USER_MODERATION", "N8N_PIPELINES", "AUDIT_LOGS", "SYSTEM_CONFIG"],
            "isVerified": True,
            "isSuspended": False,
            "mfaEnabled": False,
            "createdAt": "2026-07-01 00:00:00"
        }
    ]
    db.users.insert_many(users)
    print(f"Seeded {len(users)} users successfully.")
    
    # ── 2. Jobs ───────────────────────────────────────────────────────────────
    jobs = [
        {
            "id": "job_1",
            "title": "AI Fullstack Engineer (Early Career)",
            "company": "Stripe",
            "recruiterId": "rec_1",
            "recruiterName": "Sarah Chen",
            "logo": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80",
            "location": "San Francisco, CA / Remote",
            "type": "Full-Time",
            "experienceLevel": "Entry / Early Career (0-2 Yrs)",
            "salary": "$145,000 - $175,000 + Equity",
            "postedDate": "2026-08-28",
            "deadline": "2026-09-30",
            "description": "We are looking for an exceptional Early Career Fullstack Engineer to build the next generation of AI-driven developer payment tools at Stripe.",
            "essentialSkills": ["React", "TypeScript", "Python", "Node.js"],
            "secondarySkills": ["FastAPI", "Docker", "PostgreSQL", "PyTorch", "GraphQL"],
            "requirements": [
                "Bachelor's or Master's in Computer Science or equivalent practical experience",
                "Demonstrated experience with React, TypeScript, and modern backend services",
                "Solid understanding of RESTful APIs, database modeling, and automated testing"
            ],
            "perks": [
                "Generous health & wellness stipend",
                "Annual $4,000 continuous learning budget",
                "Flexible remote-first culture"
            ],
            "status": "active",
            "featured": True,
            "applicantsCount": 18,
            "screeningThreshold": 75,
            "approvedColleges": ["col_1", "col_2"]
        },
        {
            "id": "job_2",
            "title": "GenAI Research & Systems Engineer",
            "company": "OpenAI",
            "recruiterId": "rec_2",
            "recruiterName": "Marcus Brody",
            "logo": "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=100&auto=format&fit=crop&q=80",
            "location": "San Francisco, CA",
            "type": "Full-Time",
            "experienceLevel": "Entry to Mid (1-3 Yrs)",
            "salary": "$180,000 - $225,000 + Equity",
            "postedDate": "2026-08-30",
            "deadline": "2026-10-15",
            "description": "Join the Applied AI team at OpenAI. Help design inference pipelines, fine-tune models, and deploy reliable LLM agents.",
            "essentialSkills": ["Python", "PyTorch", "Docker", "FastAPI"],
            "secondarySkills": ["Kubernetes", "AWS", "Next.js", "Redis"],
            "requirements": [
                "Degree in Computer Science, Machine Learning, or related field",
                "Proficiency with PyTorch, distributed training concepts, or LoRA fine-tuning"
            ],
            "perks": ["Top-of-market compensation", "Relocation assistance"],
            "status": "active",
            "featured": True,
            "applicantsCount": 34,
            "screeningThreshold": 80,
            "approvedColleges": ["col_1"]
        },
        {
            "id": "job_3",
            "title": "Cloud Data Platform Engineer",
            "company": "Google DeepMind",
            "recruiterId": "rec_1",
            "recruiterName": "Sarah Chen",
            "logo": "https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=100&auto=format&fit=crop&q=80",
            "location": "Mountain View, CA / Hybrid",
            "type": "Full-Time",
            "experienceLevel": "Early Career (0-2 Yrs)",
            "salary": "$150,000 - $185,000 + Stock",
            "postedDate": "2026-09-01",
            "deadline": "2026-10-01",
            "description": "Google DeepMind is expanding its core infrastructure team for petabyte-scale data pipelines and distributed compute.",
            "essentialSkills": ["Python", "AWS", "Spark", "Kubernetes", "PostgreSQL"],
            "secondarySkills": ["Snowflake", "Terraform", "Docker"],
            "requirements": ["Experience with big data distributed systems", "Docker and Kubernetes orchestration"],
            "perks": ["Google campus amenities", "20% Innovation time"],
            "status": "active",
            "featured": False,
            "applicantsCount": 12,
            "screeningThreshold": 70,
            "approvedColleges": ["col_1", "col_2"]
        }
    ]
    db.jobs.insert_many(jobs)
    print(f"Seeded {len(jobs)} jobs successfully.")
    
    # ── 3. Applications ───────────────────────────────────────────────────────
    applications = [
        {
            "id": "app_1",
            "jobId": "job_1",
            "jobTitle": "AI Fullstack Engineer (Early Career)",
            "company": "Stripe",
            "studentId": "stu_1",
            "studentName": "Alex Rivera",
            "studentEmail": "alex.rivera@stanford.edu",
            "studentAvatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "appliedDate": "2026-08-29",
            "matchScore": 95,
            "matchBreakdown": {
                "essentialMatched": ["React", "TypeScript", "Python", "Node.js"],
                "essentialMissing": [],
                "secondaryMatched": ["FastAPI", "Docker", "PostgreSQL", "PyTorch", "GraphQL"],
                "secondaryMissing": []
            },
            "status": "Interview",
            "stageHistory": [
                {"stage": "Applied", "timestamp": "2026-08-29 10:15 AM", "note": "Application submitted via Stanford Campus Portal UAG"},
                {"stage": "AI Screened", "timestamp": "2026-08-29 10:16 AM", "note": "n8n AI Screening Webhook passed: Match Score 95%"},
                {"stage": "Shortlisted", "timestamp": "2026-08-30 02:00 PM", "note": "Recruiter approved candidate for technical round"},
                {"stage": "Interview", "timestamp": "2026-09-02 11:30 AM", "note": "Scheduled Round 1: AI & System Architecture Discussion"}
            ],
            "aiSummary": "Exceptional match! Candidate has strong hands-on experience in React, Python, and PyTorch from Stanford & Synthetix AI internship."
        },
        {
            "id": "app_2",
            "jobId": "job_2",
            "jobTitle": "GenAI Research & Systems Engineer",
            "company": "OpenAI",
            "studentId": "stu_1",
            "studentName": "Alex Rivera",
            "studentEmail": "alex.rivera@stanford.edu",
            "studentAvatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "appliedDate": "2026-09-01",
            "matchScore": 91,
            "matchBreakdown": {
                "essentialMatched": ["Python", "PyTorch", "Docker", "FastAPI"],
                "essentialMissing": [],
                "secondaryMatched": ["Next.js"],
                "secondaryMissing": ["Kubernetes", "AWS", "Redis"]
            },
            "status": "AI Screened",
            "stageHistory": [
                {"stage": "Applied", "timestamp": "2026-09-01 04:20 PM", "note": "Application submitted"},
                {"stage": "AI Screened", "timestamp": "2026-09-01 04:21 PM", "note": "Automated GenAI parsing passed with 91% match."}
            ],
            "aiSummary": "Strong AI research profile with Stanford lab background and PyTorch/LoRA fine-tuning experience."
        },
        {
            "id": "app_3",
            "jobId": "job_3",
            "jobTitle": "Cloud Data Platform Engineer",
            "company": "Google DeepMind",
            "studentId": "stu_2",
            "studentName": "Elena Rostova",
            "studentEmail": "elena.r@mit.edu",
            "studentAvatar": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_2",
            "collegeName": "MIT",
            "appliedDate": "2026-09-02",
            "matchScore": 98,
            "status": "Offered",
            "stageHistory": [
                {"stage": "Applied", "timestamp": "2026-09-02 09:00 AM", "note": "Direct application via MIT Campus Portal"},
                {"stage": "AI Screened", "timestamp": "2026-09-02 09:01 AM", "note": "Passed automated threshold filter: Score 98%"},
                {"stage": "Shortlisted", "timestamp": "2026-09-02 01:15 PM", "note": "Recruiter flagged candidate for high priority hiring pipeline"},
                {"stage": "Interview", "timestamp": "2026-09-03 10:00 AM", "note": "Completed technical interview with Staff Infrastructure Engineer"},
                {"stage": "Offered", "timestamp": "2026-09-03 04:00 PM", "note": "Official Full-time offer extended: $185,000 + Stock"}
            ],
            "aiSummary": "Perfect 98% skill alignment with Spark, Kubernetes, and Terraform cloud automation."
        },
        {
            "id": "app_4",
            "jobId": "job_1",
            "jobTitle": "AI Fullstack Engineer (Early Career)",
            "company": "Stripe",
            "studentId": "stu_3",
            "studentName": "David Kim",
            "studentEmail": "david.kim@stanford.edu",
            "studentAvatar": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "appliedDate": "2026-09-01",
            "matchScore": 92,
            "status": "Shortlisted",
            "stageHistory": [
                {"stage": "Applied", "timestamp": "2026-09-01 11:00 AM", "note": "Application submitted via Stanford Career Portal"},
                {"stage": "AI Screened", "timestamp": "2026-09-01 11:01 AM", "note": "AI match score 92%"},
                {"stage": "Shortlisted", "timestamp": "2026-09-02 03:00 PM", "note": "Portfolio reviewed — technical match confirmed"}
            ],
            "aiSummary": "Exceptional frontend & fullstack portfolio with Stripe match."
        },
        {
            "id": "app_5",
            "jobId": "job_1",
            "jobTitle": "AI Fullstack Engineer (Early Career)",
            "company": "Stripe",
            "studentId": "stu_2",
            "studentName": "Elena Rostova",
            "studentEmail": "elena.r@mit.edu",
            "studentAvatar": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
            "collegeId": "col_2",
            "collegeName": "MIT",
            "appliedDate": "2026-08-30",
            "matchScore": 94,
            "status": "Shortlisted",
            "stageHistory": [
                {"stage": "Applied", "timestamp": "2026-08-30 08:00 AM", "note": "Application submitted via MIT Portal"},
                {"stage": "AI Screened", "timestamp": "2026-08-30 08:01 AM", "note": "AI Screened match score 94%"},
                {"stage": "Shortlisted", "timestamp": "2026-08-31 01:00 PM", "note": "Shortlisted for technical review"}
            ],
            "aiSummary": "Strong fullstack capabilities with top tier MIT credentials."
        }
    ]
    db.applications.insert_many(applications)
    print(f"Seeded {len(applications)} applications successfully.")
    
    # ── 4. Campus Placement Drives ─────────────────────────────────────────────
    drives = [
        {
            "id": "drive_1",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "recruiterId": "rec_1",
            "recruiterName": "Sarah Chen",
            "company": "Stripe",
            "title": "Stripe Fall 2026 On-Campus AI & Fullstack Placement Drive",
            "jobId": "job_1",
            "driveDate": "2026-09-18",
            "minGpaRequirement": 3.5,
            "eligibleDepartments": ["Computer Science", "Electrical Engineering", "Symbolic Systems"],
            "status": "Confirmed",
            "registeredCandidatesCount": 24,
            "salaryOffer": "$145,000 - $175,000 + Equity",
            "venue": "Stanford Packard Building & Virtual n8n Gateway"
        },
        {
            "id": "drive_2",
            "collegeId": "col_1",
            "collegeName": "Stanford University",
            "recruiterId": "rec_2",
            "recruiterName": "Marcus Brody",
            "company": "OpenAI",
            "title": "OpenAI Campus Hack & FastTrack Hiring Drive",
            "jobId": "job_2",
            "driveDate": "2026-09-25",
            "minGpaRequirement": 3.7,
            "eligibleDepartments": ["Computer Science", "AI & Robotics", "Applied Math"],
            "status": "Confirmed",
            "registeredCandidatesCount": 38,
            "salaryOffer": "$180,000 - $225,000 + Equity",
            "venue": "Gates Computer Science Building Hall A"
        }
    ]
    db.campus_drives.insert_many(drives)
    print(f"Seeded {len(drives)} campus placement drives successfully.")
    
    # ── 5. Interviews ─────────────────────────────────────────────────────────
    interviews = [
        {
            "id": "int_1",
            "applicationId": "app_1",
            "candidateName": "Alex Rivera",
            "candidateEmail": "alex.rivera@stanford.edu",
            "candidateAvatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            "jobTitle": "AI Fullstack Engineer (Early Career)",
            "company": "Stripe",
            "date": "2026-09-10",
            "time": "11:00",
            "timezone": "PST",
            "interviewer": "Sarah Chen",
            "recruiterId": "rec_1",
            "studentId": "stu_1",
            "type": "Technical",
            "format": "Video Call",
            "meetingLink": "https://meet.google.com/abc-defg-hij",
            "status": "Scheduled",
            "notes": "Focus on system design & AI integration patterns.",
            "scheduledAt": "2026-09-02 11:30:00"
        }
    ]
    db.interviews.insert_many(interviews)
    print(f"Seeded {len(interviews)} interviews successfully.")
    
    # ── 6. System Configuration (AI Weights: 60/25/15) ─────────────────────────
    db.system_config.update_one(
        {"type": "scoring_weights"},
        {"$set": {
            "type": "scoring_weights",
            "weights": {"essential": 0.60, "secondary": 0.25, "baseline": 0.15},
            "updatedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        }},
        upsert=True
    )
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_all()
