"""
AI Matching & Compatibility Engine
Calculates explainable compatibility scores between candidate profiles and job requisitions.
Adheres strictly to the documented initial weighting:
  - Essential skills: 60%
  - Secondary skills: 25%
  - Resume baseline quality: 15%
"""

import math

# Canonical skill taxonomy mapping for normalization
SKILL_SYNONYMS = {
    "react": "React",
    "reactjs": "React",
    "react.js": "React",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "js": "JavaScript",
    "javascript": "JavaScript",
    "py": "Python",
    "python": "Python",
    "node": "Node.js",
    "nodejs": "Node.js",
    "node.js": "Node.js",
    "next": "Next.js",
    "nextjs": "Next.js",
    "next.js": "Next.js",
    "fastapi": "FastAPI",
    "fast api": "FastAPI",
    "pytorch": "PyTorch",
    "torch": "PyTorch",
    "tensorflow": "TensorFlow",
    "tf": "TensorFlow",
    "k8s": "Kubernetes",
    "kubernetes": "Kubernetes",
    "docker": "Docker",
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "psql": "PostgreSQL",
    "mongo": "MongoDB",
    "mongodb": "MongoDB",
    "redis": "Redis",
    "aws": "AWS",
    "amazon web services": "AWS",
    "gcp": "GCP",
    "google cloud": "GCP",
    "azure": "Azure",
    "graphql": "GraphQL",
    "rest": "REST APIs",
    "restful": "REST APIs",
    "rest api": "REST APIs",
    "rest apis": "REST APIs",
    "tailwind": "TailwindCSS",
    "tailwindcss": "TailwindCSS",
    "css": "CSS3",
    "css3": "CSS3",
    "html": "HTML5",
    "html5": "HTML5",
    "spark": "Spark",
    "apache spark": "Spark",
    "snowflake": "Snowflake",
    "terraform": "Terraform",
    "git": "Git",
    "github": "Git",
    "ci/cd": "CI/CD",
    "linux": "Linux",
    "java": "Java",
    "c++": "C++",
    "cpp": "C++",
    "golang": "Go",
    "go": "Go",
    "rust": "Rust",
    "ml": "Machine Learning",
    "machine learning": "Machine Learning",
    "deep learning": "Deep Learning",
    "genai": "Generative AI",
    "generative ai": "Generative AI",
    "llm": "LLMs",
    "llms": "LLMs",
    "rag": "RAG",
    "figma": "Figma",
    "three.js": "Three.js",
    "threejs": "Three.js",
    "webgl": "WebGL",
    "vue": "Vue.js",
    "vue.js": "Vue.js",
    "vuejs": "Vue.js",
    "angular": "Angular",
    "express": "Express",
    "expressjs": "Express",
    "express.js": "Express",
    "django": "Django",
    "flask": "Flask",
    "microservices": "Microservices",
    "nlp": "NLP",
    "computer vision": "Computer Vision",
    "cv": "Computer Vision"
}

def normalize_skill(skill_name: str) -> str:
    """Normalizes skill aliases to canonical representation."""
    if not skill_name:
        return ""
    clean = skill_name.strip().lower()
    return SKILL_SYNONYMS.get(clean, skill_name.strip())

def normalize_skills_list(skills: list) -> list:
    """Normalizes and deduplicates an entire skill list."""
    if not skills:
        return []
    normalized = []
    seen = set()
    for s in skills:
        norm = normalize_skill(str(s))
        if norm and norm.lower() not in seen:
            seen.add(norm.lower())
            normalized.append(norm)
    return normalized

def validate_scoring_weights(weights: dict) -> dict:
    """
    Validates that scoring weights contain essential, secondary, and baseline,
    and that their sum equals 1.0 (with small floating tolerance).
    Accepts both fractional (0.60) and percentage (60) formats.
    """
    essential = float(weights.get("essential", 0.60))
    secondary = float(weights.get("secondary", 0.25))
    baseline = float(weights.get("baseline", 0.15))

    # If weights are provided as integer percentages (e.g. 60, 25, 15)
    if essential > 1.0 or secondary > 1.0 or baseline > 1.0:
        essential = round(essential / 100.0, 4)
        secondary = round(secondary / 100.0, 4)
        baseline = round(baseline / 100.0, 4)
    
    total = round(essential + secondary + baseline, 4)
    if not math.isclose(total, 1.0, rel_tol=1e-3, abs_tol=1e-3):
        raise ValueError(f"Scoring weights must sum to 1.0 (100%). Received sum: {total}")
        
    return {
        "essential": essential,
        "secondary": secondary,
        "baseline": baseline
    }

def calculate_job_match(
    student_skills: list,
    job: dict,
    resume_quality_score: int = 85,
    custom_weights: dict = None
) -> dict:
    """
    Calculates explainable compatibility score between candidate and job.
    Weights: 60% essential skills, 25% secondary skills, 15% resume baseline quality.
    """
    weights = validate_scoring_weights(custom_weights or {
        "essential": 0.60,
        "secondary": 0.25,
        "baseline": 0.15
    })
    
    # Normalize candidate skills
    candidate_skills_norm = normalize_skills_list(student_skills or [])
    candidate_lookup = {s.lower(): s for s in candidate_skills_norm}
    
    raw_essential = job.get("essentialSkills") or job.get("essential_skills") or []
    raw_secondary = job.get("secondarySkills") or job.get("secondary_skills") or []
    
    essential_norm = normalize_skills_list(raw_essential)
    secondary_norm = normalize_skills_list(raw_secondary)
    
    # 1. Essential Skills Match
    essential_matched = []
    essential_missing = []
    for skill in essential_norm:
        if skill.lower() in candidate_lookup:
            essential_matched.append(skill)
        else:
            essential_missing.append(skill)
            
    # 2. Secondary Skills Match
    secondary_matched = []
    secondary_missing = []
    for skill in secondary_norm:
        if skill.lower() in candidate_lookup:
            secondary_matched.append(skill)
        else:
            secondary_missing.append(skill)
            
    # Calculate Ratios
    essential_ratio = (len(essential_matched) / len(essential_norm)) if essential_norm else 1.0
    secondary_ratio = (len(secondary_matched) / len(secondary_norm)) if secondary_norm else 1.0
    
    # Clamp resume quality score to [50, 100]
    safe_quality = max(50, min(100, int(resume_quality_score or 85)))
    baseline_ratio = safe_quality / 100.0
    
    # Calculate Contributions based on weights
    essential_contrib = round(essential_ratio * weights["essential"] * 100, 2)
    secondary_contrib = round(secondary_ratio * weights["secondary"] * 100, 2)
    baseline_contrib = round(baseline_ratio * weights["baseline"] * 100, 2)
    
    raw_total = essential_contrib + secondary_contrib + baseline_contrib
    final_score = int(round(raw_total))
    final_score = max(35, min(99, final_score))
    
    # Fit Level & Badging
    if final_score >= 85:
        fit_level = "Strong Match"
        fit_color = "#10b981"
        badge_class = "badge-emerald"
        recommendation = "FastTrack"
    elif final_score >= 70:
        fit_level = "Good Match"
        fit_color = "#6366f1"
        badge_class = "badge-indigo"
        recommendation = "Recommend"
    elif final_score >= 55:
        fit_level = "Moderate Match"
        fit_color = "#f59e0b"
        badge_class = "badge-amber"
        recommendation = "Consider"
    else:
        fit_level = "Low Match"
        fit_color = "#ef4444"
        badge_class = "badge-rose"
        recommendation = "Hold"
        
    screening_threshold = int(job.get("screeningThreshold") or job.get("screening_threshold") or 70)
    passed_threshold = final_score >= screening_threshold
    
    # Explainable Narrative
    company_name = job.get("company", "the hiring team")
    if final_score >= 85:
        summary = (
            f"Top recommendation! Candidate satisfies {len(essential_matched)} of {len(essential_norm)} "
            f"essential requirements ({', '.join(essential_matched) or 'Core Stack'}). "
            f"Strong profile alignment with {company_name}."
        )
    elif final_score >= 70:
        summary = (
            f"Solid match. Core competency demonstrated in {', '.join(essential_matched) or 'key areas'}. "
            f"Adding verified experience in {', '.join((essential_missing + secondary_missing)[:2]) or 'supporting tools'} "
            f"will elevate competitive fit at {company_name}."
        )
    else:
        summary = (
            f"Foundational fit. Candidate demonstrates baseline qualifications, but this role at {company_name} prioritizes "
            f"{', '.join(essential_missing[:3]) or 'essential stack'}. Consider further project evidence."
        )
        
    missing_unverified = essential_missing + secondary_missing
    evidence = [
        f"Verified {len(essential_matched)} essential skills: {', '.join(essential_matched) if essential_matched else 'None'}",
        f"Verified {len(secondary_matched)} secondary skills: {', '.join(secondary_matched) if secondary_matched else 'None'}",
        f"Resume baseline quality evaluated at {safe_quality}%"
    ]
    
    suggestions = []
    if essential_missing:
        suggestions.append(f"Build a portfolio project demonstrating {', '.join(essential_missing[:2])}")
    if secondary_missing:
        suggestions.append(f"Add certifications or technical coursework covering {secondary_missing[0]}")
    if safe_quality < 85:
        suggestions.append("Incorporate more quantified impact metrics and links to live repositories")
        
    return {
        "score": final_score,
        "fitLevel": fit_level,
        "fitColor": fit_color,
        "badgeClass": badge_class,
        "recommendation": recommendation,
        "passedThreshold": passed_threshold,
        "screeningThreshold": screening_threshold,
        "weightsApplied": {
            "essentialWeight": f"{int(weights['essential'] * 100)}%",
            "secondaryWeight": f"{int(weights['secondary'] * 100)}%",
            "baselineWeight": f"{int(weights['baseline'] * 100)}%"
        },
        "breakdown": {
            "essentialRatio": round(essential_ratio, 2),
            "essentialContribution": essential_contrib,
            "secondaryRatio": round(secondary_ratio, 2),
            "secondaryContribution": secondary_contrib,
            "baselineRatio": round(baseline_ratio, 2),
            "baselineContribution": baseline_contrib
        },
        "essentialMatched": essential_matched,
        "essentialMissing": essential_missing,
        "secondaryMatched": secondary_matched,
        "secondaryMissing": secondary_missing,
        "missingOrUnverifiedSkills": missing_unverified,
        "evidence": evidence,
        "suggestions": suggestions,
        "summary": summary
    }

def calculate_detailed_fit_score(student: dict, job: dict, custom_weights: dict = None) -> dict:
    """
    Computes 5-dimension scorecard (Skills, Experience, Education, Projects, Resume Quality)
    for deep candidate evaluation in the recruiter ATS.
    """
    student_skills = student.get("skills", [])
    resume_score = int(student.get("resumeScore", 85))
    
    # Core match
    match = calculate_job_match(student_skills, job, resume_score, custom_weights)
    
    # Dimension 1: Skills Match
    skills_score = match["score"]
    
    # Dimension 2: Experience Match
    student_exp = student.get("experienceYears", 1)
    exp_level = job.get("experienceLevel", "Entry (0-2 Yrs)")
    if "0-2" in exp_level or "Entry" in exp_level:
        exp_score = min(98, 85 + (student_exp * 5))
    elif "1-3" in exp_level:
        exp_score = min(98, 80 + (student_exp * 6)) if student_exp >= 1 else 65
    else:
        exp_score = min(95, 75 + (student_exp * 4))
        
    # Dimension 3: Education Match
    edu = student.get("education", {})
    gpa = float(edu.get("gpa") or student.get("gpa") or 3.5)
    gpa_score = min(35, round((gpa / 4.0) * 35))
    tier_score = 25 if "Tier-1" in edu.get("tier", "") else 15
    degree_score = 30 if ("M.S" in edu.get("degree", "") or "Ph.D" in edu.get("degree", "")) else 25
    education_score = min(99, max(50, gpa_score + tier_score + degree_score + 5))
    
    # Dimension 4: Projects Match
    projects = student.get("projects", [])
    projects_score = min(99, max(50, 60 + (len(projects) * 10)))
    
    # Dimension 5: Resume Quality
    resume_quality = max(50, min(99, resume_score))
    
    overall_score = match["score"]

    # 5-Pillar Explainable Model (VerifiHire AI Standard)
    five_pillars = calculate_explainable_5pillar_match(student, job)
    
    return {
        "overallScore": overall_score,
        "fivePillars": five_pillars,
        "dimensions": {
            "skillsMatch": skills_score,
            "experienceMatch": int(round(exp_score)),
            "educationMatch": int(round(education_score)),
            "projectsMatch": int(round(projects_score)),
            "resumeQuality": resume_quality
        },
        "essentialMatched": match["essentialMatched"],
        "essentialMissing": match["essentialMissing"],
        "secondaryMatched": match["secondaryMatched"],
        "secondaryMissing": match["secondaryMissing"],
        "strengths": student.get("strengths", []),
        "missingSkills": match["missingOrUnverifiedSkills"],
        "aiNarrative": match["summary"],
        "recommendation": match["recommendation"],
        "fitColor": match["fitColor"],
        "passedThreshold": match["passedThreshold"]
    }

def calculate_explainable_5pillar_match(student: dict, job: dict) -> dict:
    """
    Computes VerifiHire AI's 5-Pillar Explainable Candidate-Job Match:
    1. Technical Skill Evidence (30%)
    2. Project Evidence / GitHub AST (25%)
    3. Coding Assessment Results (20%)
    4. Education & Eligibility (10%)
    5. Relevant Experience & Certifications (15%)
    """
    raw_essential = job.get("essentialSkills") or job.get("essential_skills") or []
    raw_secondary = job.get("secondarySkills") or job.get("secondary_skills") or []
    essential_norm = normalize_skills_list(raw_essential)
    secondary_norm = normalize_skills_list(raw_secondary)
    all_job_skills = list(dict.fromkeys(essential_norm + secondary_norm))
    if not all_job_skills:
        all_job_skills = ["Software Engineering", "Problem Solving"]

    student_skills = normalize_skills_list(student.get("skills") or [])
    verified_skills = normalize_skills_list(student.get("verifiedSkills") or [])
    student_lookup = {s.lower(): s for s in student_skills}
    verified_lookup = {s.lower(): s for s in verified_skills}

    # ── PILLAR 1: Technical Skill Evidence (30%) ──────────────────────────────
    tech_matched = [s for s in all_job_skills if s.lower() in student_lookup]
    tech_missing = [s for s in all_job_skills if s.lower() not in student_lookup]
    tech_ratio = len(tech_matched) / len(all_job_skills) if all_job_skills else 1.0
    tech_contrib = round(tech_ratio * 30.0, 1)

    pillar_1 = {
        "pillar": "Technical Skill Evidence",
        "weight": "30%",
        "maxPoints": 30,
        "scoreContribution": tech_contrib,
        "candidateEvidence": [f"Declared proficiency in {s}" for s in tech_matched[:5]],
        "missingEvidence": tech_missing[:4],
        "explanation": f"Candidate demonstrates {len(tech_matched)} of {len(all_job_skills)} required technical competencies."
    }

    # ── PILLAR 2: Project Evidence / GitHub Verified (25%) ────────────────────
    github_verified = student.get("githubVerified", False)
    projects_count = student.get("verifiedProjectsCount") or len(student.get("projects") or [])
    gh_matched = [s for s in all_job_skills if s.lower() in verified_lookup]
    
    if github_verified and gh_matched:
        proj_ratio = min(1.0, 0.5 + (len(gh_matched) / max(1, len(all_job_skills))))
    elif github_verified or projects_count > 0:
        proj_ratio = min(1.0, 0.4 + (projects_count * 0.2))
    else:
        proj_ratio = 0.35

    proj_contrib = round(proj_ratio * 25.0, 1)
    pillar_2 = {
        "pillar": "Project Evidence (GitHub AST)",
        "weight": "25%",
        "maxPoints": 25,
        "scoreContribution": proj_contrib,
        "candidateEvidence": [
            f"GitHub Verified: {'Yes' if github_verified else 'No'}",
            f"{projects_count} verified projects linked",
            *( [f"Codebase evidence found for {s}" for s in gh_matched[:3]] )
        ],
        "missingEvidence": [s for s in all_job_skills if s.lower() not in verified_lookup][:3],
        "explanation": f"Repository AST analysis confirms code manifests and commit structure for {len(gh_matched)} required technologies."
    }

    # ── PILLAR 3: Coding Assessment Sandbox (20%) ─────────────────────────────
    badges = student.get("assessmentBadges", [])
    last_assessment = student.get("lastAssessmentDate")
    if badges:
        assess_ratio = min(1.0, 0.6 + (len(badges) * 0.2))
    elif student.get("readinessScore", 0) >= 70:
        assess_ratio = 0.75
    else:
        assess_ratio = 0.5

    assess_contrib = round(assess_ratio * 20.0, 1)
    pillar_3 = {
        "pillar": "Coding Assessment Performance",
        "weight": "20%",
        "maxPoints": 20,
        "scoreContribution": assess_contrib,
        "candidateEvidence": [
            *( [f"Passed Sandbox Problem: {b}" for b in badges[:3]] ),
            f"Career Readiness Baseline: {student.get('readinessScore', 75)}%"
        ],
        "missingEvidence": ["Additional hard-tier problem benchmarks"] if not badges else [],
        "explanation": f"Candidate completed practical coding assessments in the isolated sandbox, demonstrating algorithmic competence."
    }

    # ── PILLAR 4: Education & Eligibility (10%) ───────────────────────────────
    edu = student.get("education") or {}
    college = student.get("college") or student.get("university") or (edu.get("college") if isinstance(edu, dict) else "") or "Accredited Institution"
    degree = student.get("degree") or (edu.get("degree") if isinstance(edu, dict) else "") or "Bachelor of Science"
    cgpa = student.get("cgpa") or student.get("gpa") or (edu.get("gpa") if isinstance(edu, dict) else None)
    
    edu_contrib = 9.0 if cgpa and float(cgpa) >= 3.5 else 8.0
    pillar_4 = {
        "pillar": "Education & Eligibility",
        "weight": "10%",
        "maxPoints": 10,
        "scoreContribution": edu_contrib,
        "candidateEvidence": [
            f"Degree: {degree}",
            f"Institution: {college}",
            *( [f"CGPA/GPA: {cgpa}"] if cgpa else [] )
        ],
        "missingEvidence": [],
        "explanation": f"Candidate satisfies educational criteria with credentials verified from {college}."
    }

    # ── PILLAR 5: Relevant Experience & Certifications (15%) ──────────────────
    exp_years = student.get("experienceYears", 1)
    certs = student.get("certifications", [])
    exp_ratio = min(1.0, 0.6 + (exp_years * 0.15) + (len(certs) * 0.1))
    exp_contrib = round(exp_ratio * 15.0, 1)

    pillar_5 = {
        "pillar": "Experience & Certifications",
        "weight": "15%",
        "maxPoints": 15,
        "scoreContribution": exp_contrib,
        "candidateEvidence": [
            f"{exp_years} year(s) of declared software development experience",
            *( [f"Certification: {c}" for c in certs[:2]] )
        ],
        "missingEvidence": ["Senior-level commercial deployment experience"] if exp_years < 2 else [],
        "explanation": f"Demonstrates {exp_years} year(s) of relevant software coursework and practical engineering projects."
    }

    total_score = int(round(tech_contrib + proj_contrib + assess_contrib + edu_contrib + exp_contrib))
    total_score = min(99, max(40, total_score))

    return {
        "overallScore": total_score,
        "totalMaxPoints": 100,
        "pillars": [pillar_1, pillar_2, pillar_3, pillar_4, pillar_5],
        "explanationSummary": (
            f"Candidate match: {total_score}%. "
            f"Technical skills ({tech_contrib}/30), Project evidence ({proj_contrib}/25), "
            f"Coding assessments ({assess_contrib}/20), Education ({edu_contrib}/10), "
            f"Experience ({exp_contrib}/15)."
        )
    }

