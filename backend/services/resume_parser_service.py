"""
Deterministic resume text extraction and evidence-based ATS analysis.

The parser intentionally returns only information supported by the supplied
text. It does not require or call an external AI service.
"""

import re
from datetime import datetime, timezone
from pathlib import Path

from backend.services.ai_matching_service import (
    SKILL_SYNONYMS,
    normalize_skill,
)


KNOWN_TECHNICAL_SKILLS = [
    "React", "TypeScript", "JavaScript", "Python", "PyTorch", "TensorFlow",
    "Node.js", "Next.js", "FastAPI", "Docker", "Kubernetes", "PostgreSQL",
    "MongoDB", "Redis", "AWS", "GCP", "Azure", "GraphQL", "REST APIs",
    "TailwindCSS", "CSS3", "HTML5", "Spark", "Snowflake", "Terraform",
    "Git", "CI/CD", "Linux", "Java", "C++", "Go", "Rust", "Machine Learning",
    "Deep Learning", "Generative AI", "LLMs", "RAG", "Figma", "Three.js",
    "WebGL", "Vue.js", "Angular", "Express", "Django", "Flask",
    "Data Structures", "Algorithms", "System Design", "Microservices",
    "NLP", "Computer Vision", "Salesforce", "CRM", "Excel", "Microsoft Office",
    "HubSpot", "SEO", "SEM", "Google Analytics", "QuickBooks", "Tally",
    "SAP", "Payroll", "Recruitment", "ATS", "HRIS", "PowerPoint", "Word",
    "Accounting", "Financial Analysis", "Budgeting", "Forecasting",
    "Customer Support", "Zendesk", "Freshdesk", "Jira", "Confluence",
    "SQL", "Tableau", "Power BI", "Data Analysis", "Statistics",
]

SOFT_SKILLS = [
    "Communication", "Leadership", "Teamwork", "Problem Solving",
    "Critical Thinking", "Time Management", "Adaptability", "Creativity",
    "Collaboration", "Customer Service", "Negotiation", "Presentation",
    "Project Management", "Decision Making", "Attention to Detail",
]

AMBIGUOUS_SKILL_ALIASES = {"go", "ts", "py", "ml", "cv", "ai", "rest"}

DEGREE_PATTERN = re.compile(
    r"\b("
    r"ph\.?\s*d\.?|doctor(?:ate)?|"
    r"master(?:'s)?(?:\s+of\s+[a-z ]+)?|"
    r"m\.?\s*(?:tech|sc|s|ba)|mba|"
    r"bachelor(?:'s)?(?:\s+of\s+[a-z ]+)?|"
    r"b\.?\s*(?:tech|e|sc|s|a)|bca|bsc|"
    r"diploma|associate(?:'s)?\s+degree"
    r")\b",
    re.IGNORECASE,
)

EDUCATION_LABEL_PATTERN = re.compile(
    r"\b(?:university|college|institute|school|academy)\b",
    re.IGNORECASE,
)

SECTION_HEADINGS = {
    "summary": ("summary", "professional summary", "profile", "objective"),
    "skills": ("skills", "technical skills", "core competencies", "expertise"),
    "experience": (
        "experience", "work experience", "employment history",
        "professional experience", "career history",
    ),
    "education": ("education", "academic background", "qualifications"),
    "projects": ("projects", "project experience", "portfolio"),
    "certifications": (
        "certifications", "certificates", "licenses",
        "professional development",
    ),
}


def _normalize_text(text: str) -> str:
    text = re.sub(r"[ \t]+", " ", text or "")
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _extract_docx(path: Path) -> str:
    try:
        from docx import Document

        document = Document(str(path))
        parts = [paragraph.text for paragraph in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                parts.append(" | ".join(cell.text for cell in row.cells))
        return "\n".join(parts)
    except Exception:
        return ""


def extract_text_from_file(file_path: Path) -> str:
    """Extract text from PDF, DOCX, or plain-text resume files."""
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix == ".pdf":
        try:
            import pdfplumber

            with pdfplumber.open(path) as pdf:
                text = "\n".join(
                    page.extract_text() or "" for page in pdf.pages
                )
            if text.strip():
                return _normalize_text(text)
            raise RuntimeError("PDF text extraction returned no content.")
        except Exception:
            try:
                from pdfminer.high_level import extract_text

                return _normalize_text(extract_text(str(path)))
            except Exception:
                return ""

    if suffix == ".docx":
        return _normalize_text(_extract_docx(path))

    try:
        return _normalize_text(path.read_text(encoding="utf-8", errors="ignore"))
    except Exception:
        return ""


def _section_text(text: str, section: str) -> str:
    headings = SECTION_HEADINGS[section]
    heading_pattern = "|".join(
        re.escape(heading) for heading in headings
    )
    pattern = re.compile(
        rf"(?im)^[ \t]*(?:{heading_pattern})[ \t]*[:\-]?[ \t]*$"
    )
    match = pattern.search(text)
    if not match:
        return ""

    all_heading_pattern = "|".join(
        re.escape(heading)
        for values in SECTION_HEADINGS.values()
        for heading in values
    )
    next_heading = re.compile(
        rf"(?im)^[ \t]*(?:{all_heading_pattern})[ \t]*[:\-]?[ \t]*$"
    )
    next_match = next_heading.search(text, match.end())
    end = next_match.start() if next_match else len(text)
    return text[match.end():end].strip()


def _extract_skills(text: str) -> list:
    found = []
    seen = set()

    aliases = {}
    for alias, canonical in SKILL_SYNONYMS.items():
        aliases.setdefault(canonical, set()).add(alias)

    for canonical in KNOWN_TECHNICAL_SKILLS:
        aliases.setdefault(canonical, set()).add(canonical.lower())

    for canonical, raw_aliases in aliases.items():
        matched = False
        for alias in raw_aliases:
            if alias in AMBIGUOUS_SKILL_ALIASES:
                exact_alias = "Go" if alias == "go" else alias.upper()
                pattern = re.compile(
                    rf"(?<![A-Za-z0-9]){re.escape(exact_alias)}"
                    rf"(?![A-Za-z0-9])"
                )
                if pattern.search(text):
                    matched = True
                    break
            else:
                pattern = re.compile(
                    rf"(?<![A-Za-z0-9]){re.escape(alias)}"
                    rf"(?![A-Za-z0-9])",
                    re.IGNORECASE,
                )
                if pattern.search(text):
                    matched = True
                    break

        if matched:
            normalized = normalize_skill(canonical)
            key = normalized.lower()
            if key not in seen:
                seen.add(key)
                found.append(normalized)

    return found


def _extract_soft_skills(text: str) -> list:
    found = []
    for skill in SOFT_SKILLS:
        if re.search(
            rf"(?<![A-Za-z]){re.escape(skill)}(?![A-Za-z])",
            text,
            re.IGNORECASE,
        ):
            found.append(skill)
    return found


def _extract_full_name(text: str) -> str:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    for line in lines[:8]:
        lower = line.lower()
        if any(
            marker in lower
            for marker in (
                "@", "http", "www.", "resume", "curriculum vitae",
                "objective", "summary", "skills", "experience",
                "education", "projects", "certifications",
            )
        ):
            continue
        if re.search(r"\d", line):
            continue
        words = re.findall(r"[A-Za-z][A-Za-z'-]*", line)
        if 2 <= len(words) <= 5:
            return " ".join(words)
    return ""


def _extract_phone(text: str) -> str:
    match = re.search(
        r"(?<!\d)(?:\+?\d{1,3}[\s.-]?)?"
        r"(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}(?!\d)",
        text,
    )
    return match.group(0).strip() if match else ""


def _extract_email(text: str) -> str:
    match = re.search(
        r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b",
        text,
        re.IGNORECASE,
    )
    return match.group(0) if match else ""


def _extract_education(text: str) -> dict:
    education_section = _section_text(text, "education")
    if education_section:
        evidence = education_section
    else:
        evidence = "\n".join(
            line for line in text.splitlines()
            if DEGREE_PATTERN.search(line)
            or EDUCATION_LABEL_PATTERN.search(line)
        )
    degree_match = DEGREE_PATTERN.search(evidence)
    degree = degree_match.group(0).strip() if degree_match else ""

    college = ""
    college_match = re.search(
        r"(?i)\b(?:university|college|institute|school|academy)"
        r"(?:\s+(?:of\s+)?[A-Za-z0-9&.'-]+){0,5}",
        evidence,
    )
    if college_match:
        college = college_match.group(0).strip()
        college = re.sub(
            r"\s*[-|,]\s*(?:19|20)\d{2}\s*$",
            "",
            college,
        )

    year_matches = re.findall(r"\b(?:19|20)\d{2}\b", evidence)
    graduation_year = ""
    if year_matches:
        graduation_year = max(year_matches)

    return {
        "degree": degree,
        "college": college,
        "graduationYear": graduation_year,
        "details": degree or college or graduation_year,
    }


def _extract_experience(text: str) -> tuple:
    experience_section = _section_text(text, "experience")
    evidence = experience_section or text
    explicit_patterns = [
        r"(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:work|professional)?\s*experience",
        r"(?:worked|working|employed)\s+(?:for\s+)?(\d+)\+?\s*(?:years?|yrs?)",
        r"(\d+)\+?\s*(?:years?|yrs?)\s+(?:in|of)\s+[A-Za-z ]+",
    ]

    years = 0
    for pattern in explicit_patterns:
        match = re.search(pattern, evidence, re.IGNORECASE)
        if match:
            years = min(40, max(0, int(match.group(1))))
            break

    if years == 0 and experience_section:
        current_year = datetime.now(timezone.utc).year
        ranges = re.findall(
            r"\b((?:19|20)\d{2})\s*(?:-|–|to)\s*"
            r"(present|current|(?:19|20)\d{2})\b",
            experience_section,
            re.IGNORECASE,
        )
        durations = []
        for start, end in ranges:
            end_year = current_year if end.lower() in {"present", "current"} else int(end)
            durations.append(max(0, end_year - int(start)))
        if durations:
            years = min(40, max(durations))

    entries = []
    if experience_section:
        for line in experience_section.splitlines():
            line = line.strip(" \t-*•")
            if len(line) >= 8:
                entries.append(line)

    return years, entries


def _extract_list_section(text: str, section: str) -> list:
    section_text = _section_text(text, section)
    if not section_text:
        return []

    entries = []
    for line in section_text.splitlines():
        clean = line.strip(" \t-*•")
        if clean:
            entries.append(clean)
    return entries


def _quality_score(
    text: str,
    skills: list,
    soft_skills: list,
    education: dict,
    experience: list,
    projects: list,
    certifications: list,
) -> int:
    score = 0
    if len(text) >= 100:
        score += 15
    if len(text) >= 300:
        score += 10
    if len(text) >= 700:
        score += 5
    if skills:
        score += min(20, len(skills) * 4)
    if soft_skills:
        score += min(10, len(soft_skills) * 2)
    if education["details"]:
        score += 10
    if experience:
        score += 10
    if projects:
        score += 10
    if certifications:
        score += 5
    if re.search(
        r"\b(?:increased|reduced|improved|accelerated|deployed|achieved|"
        r"saved|generated|delivered)\b",
        text,
        re.IGNORECASE,
    ):
        score += 15
    return min(100, score)


def parse_resume_content(raw_text: str) -> dict:
    """Parse a resume and return only evidence-supported structured fields."""
    text = _normalize_text(raw_text)
    if len(text) < 20:
        return {
            "fullName": "",
            "email": "",
            "phone": "",
            "extractedSkills": [],
            "technicalSkills": [],
            "softSkills": [],
            "experienceYears": 0,
            "experienceDuration": "",
            "workExperience": [],
            "education": "",
            "educationDetails": {},
            "degree": "",
            "college": "",
            "graduationYear": "",
            "projects": [],
            "certifications": [],
            "professionalSummary": "",
            "headline": "Insufficient resume information",
            "resumeScore": 0,
            "resumeQualityScore": 0,
            "strengths": [],
            "suggestedImprovements": [
                "Upload a readable resume containing your actual qualifications,"
                " skills, and experience."
            ],
            "missingInfoImpact": (
                "Insufficient text was available to evaluate this resume."
            ),
        }

    technical_skills = _extract_skills(text)
    soft_skills = _extract_soft_skills(text)
    education = _extract_education(text)
    experience_years, work_experience = _extract_experience(text)
    projects = _extract_list_section(text, "projects")
    certifications = _extract_list_section(text, "certifications")
    summary = _section_text(text, "summary")
    quality_score = _quality_score(
        text,
        technical_skills,
        soft_skills,
        education,
        work_experience,
        projects,
        certifications,
    )

    strengths = []
    if technical_skills:
        strengths.append(
            f"Identified skills: {', '.join(technical_skills[:5])}"
        )
    if work_experience:
        strengths.append("Work experience evidence was identified.")
    if education["details"]:
        strengths.append("Education evidence was identified.")

    improvements = []
    if not technical_skills:
        improvements.append(
            "Add actual technical or professional skills, if applicable."
        )
    if not education["details"]:
        improvements.append("Include education details if relevant.")
    if not projects:
        improvements.append("Include relevant projects or portfolio work.")
    if not re.search(
        r"\b(?:increased|reduced|improved|accelerated|deployed|achieved|"
        r"saved|generated|delivered)\b",
        text,
        re.IGNORECASE,
    ):
        improvements.append("Add measurable outcomes to describe achievements.")

    education_string = " | ".join(
        value for value in (
            education["degree"], education["college"],
            education["graduationYear"],
        ) if value
    )

    return {
        "fullName": _extract_full_name(text),
        "email": _extract_email(text),
        "phone": _extract_phone(text),
        "extractedSkills": technical_skills,
        "technicalSkills": technical_skills,
        "softSkills": soft_skills,
        "experienceYears": experience_years,
        "experienceDuration": (
            f"{experience_years} years" if experience_years else ""
        ),
        "workExperience": work_experience,
        "education": education_string,
        "educationDetails": education,
        "degree": education["degree"],
        "college": education["college"],
        "graduationYear": education["graduationYear"],
        "projects": projects,
        "certifications": certifications,
        "professionalSummary": summary,
        "headline": (
            " | ".join(technical_skills[:3])
            if technical_skills
            else "Professional Profile"
        ),
        "resumeScore": quality_score,
        "resumeQualityScore": quality_score,
        "strengths": strengths,
        "suggestedImprovements": improvements,
        "missingInfoImpact": (
            "Only explicitly identifiable resume information was extracted."
        ),
    }
