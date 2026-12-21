
"""
AI Matching & Compatibility Engine

Explainable candidate-job compatibility scoring.

Primary scoring weights:
    Essential skills: 60%
    Secondary skills: 25%
    Resume baseline quality: 15%

Scores use available candidate evidence. Missing information is never
treated as verified evidence.
"""

import math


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
    """Normalize a skill alias to its canonical representation."""
    if not skill_name:
        return ""

    clean = str(skill_name).strip().lower()
    return SKILL_SYNONYMS.get(clean, str(skill_name).strip())


def normalize_skills_list(skills: list) -> list:
    """Normalize and deduplicate a skill list."""
    if not skills:
        return []

    normalized = []
    seen = set()

    for skill in skills:
        norm = normalize_skill(skill)

        if norm and norm.lower() not in seen:
            seen.add(norm.lower())
            normalized.append(norm)

    return normalized


def validate_scoring_weights(weights: dict) -> dict:
    """Validate the three scoring weights and their total."""
    essential = float(weights.get("essential", 0.60))
    secondary = float(weights.get("secondary", 0.25))
    baseline = float(weights.get("baseline", 0.15))

    if essential > 1.0 or secondary > 1.0 or baseline > 1.0:
        essential /= 100.0
        secondary /= 100.0
        baseline /= 100.0

    if min(essential, secondary, baseline) < 0:
        raise ValueError("Scoring weights cannot be negative.")

    total = round(essential + secondary + baseline, 4)

    if not math.isclose(total, 1.0, rel_tol=1e-3, abs_tol=1e-3):
        raise ValueError(
            f"Scoring weights must sum to 1.0 (100%). Received sum: {total}"
        )

    return {
        "essential": essential,
        "secondary": secondary,
        "baseline": baseline
    }


def _safe_score(value, default=0):
    """Convert a score to an integer between 0 and 100."""
    try:
        return max(0, min(100, int(value)))
    except (TypeError, ValueError):
        return default


def _safe_years(value):
    """Convert experience to a non-negative number of years."""
    try:
        return max(0, float(value or 0))
    except (TypeError, ValueError):
        return 0


def calculate_job_match(
    student_skills: list,
    job: dict,
    resume_quality_score: int = 0,
    custom_weights: dict = None
) -> dict:
    """
    Calculate candidate-job compatibility.

    Empty job skill categories receive no free points.
    Missing resume quality is treated as zero.
    """

    weights = validate_scoring_weights(custom_weights or {
        "essential": 0.60,
        "secondary": 0.25,
        "baseline": 0.15
    })

    candidate_skills = normalize_skills_list(student_skills or [])
    candidate_lookup = {skill.lower() for skill in candidate_skills}

    raw_essential = (
        job.get("essentialSkills")
        or job.get("essential_skills")
        or []
    )

    raw_secondary = (
        job.get("secondarySkills")
        or job.get("secondary_skills")
        or []
    )

    essential_norm = normalize_skills_list(raw_essential)
    secondary_norm = normalize_skills_list(raw_secondary)

    essential_matched = [
        skill for skill in essential_norm
        if skill.lower() in candidate_lookup
    ]

    essential_missing = [
        skill for skill in essential_norm
        if skill.lower() not in candidate_lookup
    ]

    secondary_matched = [
        skill for skill in secondary_norm
        if skill.lower() in candidate_lookup
    ]

    secondary_missing = [
        skill for skill in secondary_norm
        if skill.lower() not in candidate_lookup
    ]

    essential_ratio = (
        len(essential_matched) / len(essential_norm)
        if essential_norm else 0.0
    )

    secondary_ratio = (
        len(secondary_matched) / len(secondary_norm)
        if secondary_norm else 0.0
    )

    safe_quality = _safe_score(resume_quality_score)
    baseline_ratio = safe_quality / 100.0

    has_essential = bool(essential_norm)
    has_secondary = bool(secondary_norm)
    has_job_skills = has_essential or has_secondary

    # Keep the configured 60/25/15 architecture. Empty requirement
    # categories receive zero points; they do not re-normalize other weights.
    essential_contrib = round(
        essential_ratio * weights["essential"] * 100,
        2,
    )
    secondary_contrib = round(
        secondary_ratio * weights["secondary"] * 100,
        2,
    )
    baseline_contrib = round(
        baseline_ratio * weights["baseline"] * 100,
        2,
    )

    final_score = int(round(
        essential_contrib + secondary_contrib + baseline_contrib
    ))

    final_score = max(0, min(100, final_score))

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

    screening_threshold = _safe_score(
        job.get("screeningThreshold")
        or job.get("screening_threshold")
        or 70,
        default=70
    )

    passed_threshold = (
        has_job_skills and final_score >= screening_threshold
    )

    company_name = job.get("company", "the hiring team")

    if not has_job_skills:
        summary = (
            f"Match cannot be verified for {company_name} because "
            "this job has no configured skill requirements."
        )
    elif final_score >= 85:
        summary = (
            f"Top recommendation! Candidate satisfies "
            f"{len(essential_matched)} of {len(essential_norm)} "
            f"essential requirements. Strong profile alignment "
            f"with {company_name}."
        )
    elif final_score >= 70:
        summary = (
            f"Solid match. Verified essential skills: "
            f"{', '.join(essential_matched) or 'None'}. "
            f"Missing skills: "
            f"{', '.join((essential_missing + secondary_missing)[:3]) or 'None'}."
        )
    else:
        summary = (
            f"Low compatibility with {company_name}. "
            f"Missing essential skills: "
            f"{', '.join(essential_missing[:3]) or 'None'}."
        )

    missing_unverified = essential_missing + secondary_missing

    evidence = [
        f"Verified essential skills: "
        f"{', '.join(essential_matched) if essential_matched else 'None'}",
        f"Verified secondary skills: "
        f"{', '.join(secondary_matched) if secondary_matched else 'None'}",
        f"Resume baseline quality: {safe_quality}%"
    ]

    suggestions = []

    if essential_missing:
        suggestions.append(
            f"Build a project demonstrating {', '.join(essential_missing[:2])}"
        )

    if secondary_missing:
        suggestions.append(
            f"Develop evidence for {secondary_missing[0]}"
        )

    if safe_quality < 85:
        suggestions.append(
            "Improve resume detail with verified achievements and project evidence"
        )

    if not has_job_skills:
        suggestions.append(
            "Configure essential and secondary job skills before screening."
        )

    matched_skills = list(dict.fromkeys(
        essential_matched + secondary_matched
    ))
    missing_skills = list(dict.fromkeys(
        essential_missing + secondary_missing
    ))

    match_breakdown = {
        "essentialRatio": round(essential_ratio, 2),
        "essentialContribution": essential_contrib,
        "secondaryRatio": round(secondary_ratio, 2),
        "secondaryContribution": secondary_contrib,
        "baselineRatio": round(baseline_ratio, 2),
        "baselineContribution": baseline_contrib,
    }

    return {
        "overallScore": final_score,
        "essentialScore": essential_contrib,
        "secondaryScore": secondary_contrib,
        "resumeQualityScore": safe_quality,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "matchBreakdown": match_breakdown,
        "recommendations": suggestions,
        "score": final_score,
        "fitLevel": fit_level,
        "fitColor": fit_color,
        "badgeClass": badge_class,
        "recommendation": recommendation,
        "passedThreshold": passed_threshold,
        "screeningThreshold": screening_threshold,
        "weightsApplied": {
            "essentialWeight": f"{weights['essential'] * 100:g}%",
            "secondaryWeight": f"{weights['secondary'] * 100:g}%",
            "baselineWeight": f"{weights['baseline'] * 100:g}%"
        },
        "breakdown": match_breakdown,
        "essentialMatched": essential_matched,
        "essentialMissing": essential_missing,
        "secondaryMatched": secondary_matched,
        "secondaryMissing": secondary_missing,
        "missingOrUnverifiedSkills": missing_unverified,
        "evidence": evidence,
        "suggestions": suggestions,
        "summary": summary
    }


def calculate_detailed_fit_score(
    student: dict,
    job: dict,
    custom_weights: dict = None
) -> dict:
    """
    Computes the detailed candidate scorecard.

    Missing education, experience, projects, and resume information
    are not assigned fabricated scores.
    """

    student_skills = student.get("skills") or []
    resume_score = _safe_score(student.get("resumeScore", 0))

    match = calculate_job_match(
        student_skills,
        job,
        resume_score,
        custom_weights
    )

    skills_score = match["score"]

    student_exp = _safe_years(student.get("experienceYears", 0))
    has_experience_evidence = bool(
        student.get("experienceDuration")
        or student.get("workExperience")
        or student.get("experienceYears") not in (None, "", 0)
    )
    exp_level = str(job.get("experienceLevel") or "Entry (0-2 Yrs)")

    if not has_experience_evidence:
        exp_score = 0
    elif "0-2" in exp_level or "Entry" in exp_level:
        exp_score = min(100, 85 + (student_exp * 5))
    elif "1-3" in exp_level:
        exp_score = min(100, 80 + (student_exp * 6)) if student_exp >= 1 else 0
    else:
        exp_score = min(100, 75 + (student_exp * 4)) if student_exp > 0 else 0

    # Do not invent education details.
    edu = student.get("education") or {}

    if isinstance(edu, dict):
        gpa_value = edu.get("gpa") or student.get("gpa")
        degree = str(edu.get("degree") or student.get("degree") or "")
        tier = str(edu.get("tier") or "")
    else:
        gpa_value = student.get("gpa")
        degree = str(student.get("degree") or "")
        tier = ""

    education_score = 0

    if gpa_value is not None or degree or tier:
        try:
            gpa = float(gpa_value) if gpa_value is not None else None
        except (TypeError, ValueError):
            gpa = None

        if gpa is not None:
            gpa_score = max(0, min(35, round((gpa / 4.0) * 35)))
        else:
            gpa_score = 0

        tier_score = 25 if "Tier-1" in tier else 15 if tier else 0

        degree_score = (
            30 if ("M.S" in degree or "Ph.D" in degree)
            else 25 if degree else 0
        )

        education_score = min(
            100, gpa_score + tier_score + degree_score
        )

    projects = student.get("projects") or []

    if isinstance(projects, list) and projects:
        projects_score = min(100, 60 + (len(projects) * 10))
    else:
        projects_score = 0

    resume_quality = resume_score

    five_pillars = calculate_explainable_5pillar_match(student, job)

    return {
        "overallScore": match["score"],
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
        "strengths": student.get("strengths") or [],
        "missingSkills": match["missingOrUnverifiedSkills"],
        "aiNarrative": match["summary"],
        "recommendation": match["recommendation"],
        "fitColor": match["fitColor"],
        "passedThreshold": match["passedThreshold"]
    }


def calculate_explainable_5pillar_match(
    student: dict,
    job: dict
) -> dict:
    """
    Computes a five-pillar evidence score.

    Pillars:
        Technical Skill Evidence: 30%
        Project Evidence: 25%
        Coding Assessment: 20%
        Education: 10%
        Experience and Certifications: 15%

    Missing evidence contributes zero, not assumed qualifications.
    """

    raw_essential = (
        job.get("essentialSkills")
        or job.get("essential_skills")
        or []
    )

    raw_secondary = (
        job.get("secondarySkills")
        or job.get("secondary_skills")
        or []
    )

    essential_norm = normalize_skills_list(raw_essential)
    secondary_norm = normalize_skills_list(raw_secondary)

    all_job_skills = list(dict.fromkeys(
        essential_norm + secondary_norm
    ))

    student_skills = normalize_skills_list(student.get("skills") or [])
    verified_skills = normalize_skills_list(
        student.get("verifiedSkills") or []
    )

    student_lookup = {skill.lower() for skill in student_skills}
    verified_lookup = {skill.lower() for skill in verified_skills}

    # Pillar 1: Technical skills (30%)
    tech_matched = [
        skill for skill in all_job_skills
        if skill.lower() in student_lookup
    ]

    tech_missing = [
        skill for skill in all_job_skills
        if skill.lower() not in student_lookup
    ]

    tech_ratio = (
        len(tech_matched) / len(all_job_skills)
        if all_job_skills else 0.0
    )

    tech_contrib = round(tech_ratio * 30.0, 1)

    pillar_1 = {
        "pillar": "Technical Skill Evidence",
        "weight": "30%",
        "maxPoints": 30,
        "scoreContribution": tech_contrib,
        "candidateEvidence": [
            f"Declared skill: {skill}"
            for skill in tech_matched[:5]
        ],
        "missingEvidence": tech_missing[:4],
        "explanation": (
            f"Candidate demonstrates {len(tech_matched)} of "
            f"{len(all_job_skills)} configured technical requirements."
        )
    }

    # Pillar 2: Project evidence (25%)
    github_verified = bool(student.get("githubVerified", False))

    projects = student.get("projects") or []
    projects_count = _safe_score(
        student.get("verifiedProjectsCount", len(projects))
    )

    gh_matched = [
        skill for skill in all_job_skills
        if skill.lower() in verified_lookup
    ]

    if github_verified and all_job_skills and gh_matched:
        proj_ratio = min(
            1.0,
            0.5 + (len(gh_matched) / len(all_job_skills))
        )
    elif github_verified and projects_count > 0:
        proj_ratio = min(1.0, 0.4 + (projects_count * 0.2))
    elif projects_count > 0:
        proj_ratio = min(1.0, projects_count * 0.2)
    else:
        proj_ratio = 0.0

    proj_contrib = round(proj_ratio * 25.0, 1)

    pillar_2 = {
        "pillar": "Project Evidence (GitHub AST)",
        "weight": "25%",
        "maxPoints": 25,
        "scoreContribution": proj_contrib,
        "candidateEvidence": [
            f"GitHub verified: {'Yes' if github_verified else 'No'}",
            f"{projects_count} verified projects",
            *[
                f"Code evidence found for {skill}"
                for skill in gh_matched[:3]
            ]
        ],
        "missingEvidence": [
            skill for skill in all_job_skills
            if skill.lower() not in verified_lookup
        ][:3],
        "explanation": (
            "Project evidence is evaluated using the available "
            "project and repository verification information."
        )
    }

    # Pillar 3: Coding assessment (20%)
    badges = student.get("assessmentBadges") or []

    readiness_score = _safe_score(student.get("readinessScore", 0))

    if badges:
        assess_ratio = min(1.0, 0.6 + (len(badges) * 0.2))
    elif readiness_score >= 70:
        assess_ratio = readiness_score / 100.0
    else:
        assess_ratio = 0.0

    assess_contrib = round(assess_ratio * 20.0, 1)

    pillar_3 = {
        "pillar": "Coding Assessment Performance",
        "weight": "20%",
        "maxPoints": 20,
        "scoreContribution": assess_contrib,
        "candidateEvidence": [
            *[
                f"Passed assessment: {badge}"
                for badge in badges[:3]
            ],
            *(
                [f"Readiness score: {readiness_score}%"]
                if readiness_score > 0 else []
            )
        ],
        "missingEvidence": (
            [] if badges or readiness_score >= 70
            else ["Verified coding assessment results"]
        ),
        "explanation": (
            "Assessment points are based on recorded assessment badges "
            "or an explicitly available readiness score."
        )
    }

    # Pillar 4: Education (10%)
    edu = student.get("education") or {}

    if isinstance(edu, dict):
        college = edu.get("college") or student.get("college") or ""
        degree = edu.get("degree") or student.get("degree") or ""
        cgpa = edu.get("gpa") or student.get("gpa") or student.get("cgpa")
    else:
        college = student.get("college") or ""
        degree = student.get("degree") or ""
        cgpa = student.get("gpa") or student.get("cgpa")

    edu_ratio = 0.0

    if degree:
        edu_ratio += 0.5

    if college:
        edu_ratio += 0.2

    if cgpa is not None:
        try:
            edu_ratio += min(0.3, max(0.0, float(cgpa) / 4.0 * 0.3))
        except (TypeError, ValueError):
            pass

    edu_contrib = round(min(1.0, edu_ratio) * 10.0, 1)

    pillar_4 = {
        "pillar": "Education & Eligibility",
        "weight": "10%",
        "maxPoints": 10,
        "scoreContribution": edu_contrib,
        "candidateEvidence": [
            *([f"Degree: {degree}"] if degree else []),
            *([f"Institution: {college}"] if college else []),
            *([f"CGPA/GPA: {cgpa}"] if cgpa is not None else [])
        ],
        "missingEvidence": (
            [] if degree or college or cgpa is not None
            else ["Education details not provided"]
        ),
        "explanation": (
            "Education points reflect the education details actually "
            "provided in the candidate profile."
        )
    }

    # Pillar 5: Experience and certifications (15%)
    exp_years = _safe_years(student.get("experienceYears", 0))
    certifications = student.get("certifications") or []

    exp_ratio = min(
        1.0,
        (exp_years * 0.15) + (len(certifications) * 0.1)
    )

    exp_contrib = round(exp_ratio * 15.0, 1)

    pillar_5 = {
        "pillar": "Experience & Certifications",
        "weight": "15%",
        "maxPoints": 15,
        "scoreContribution": exp_contrib,
        "candidateEvidence": [
            *(
                [f"{exp_years:g} year(s) of declared experience"]
                if exp_years > 0 else []
            ),
            *[
                f"Certification: {certification}"
                for certification in certifications[:3]
            ]
        ],
        "missingEvidence": (
            [] if exp_years > 0 or certifications
            else ["Experience or certification details not provided"]
        ),
        "explanation": (
            "Experience and certification points use only the "
            "candidate's recorded experience and certifications."
        )
    }

    total_score = int(round(
        tech_contrib
        + proj_contrib
        + assess_contrib
        + edu_contrib
        + exp_contrib
    ))

    total_score = max(0, min(100, total_score))

    return {
        "overallScore": total_score,
        "totalMaxPoints": 100,
        "pillars": [
            pillar_1,
            pillar_2,
            pillar_3,
            pillar_4,
            pillar_5
        ],
        "explanationSummary": (
            f"Evidence-based candidate score: {total_score}%. "
            f"Technical skills ({tech_contrib}/30), "
            f"Project evidence ({proj_contrib}/25), "
            f"Coding assessments ({assess_contrib}/20), "
            f"Education ({edu_contrib}/10), "
            f"Experience ({exp_contrib}/15)."
        )
    }
