"""
Resume Parser Service
Extracts text from PDF/TXT resumes and identifies skills, education, experience, and baseline ATS quality.
"""

import re
from pathlib import Path
from backend.services.ai_matching_service import normalize_skill, SKILL_SYNONYMS

# Known core skills taxonomy
ALL_KNOWN_SKILLS = [
    "React", "TypeScript", "JavaScript", "Python", "PyTorch", "TensorFlow", "Node.js", 
    "Next.js", "FastAPI", "Docker", "Kubernetes", "PostgreSQL", "MongoDB", "Redis", 
    "AWS", "GCP", "Azure", "GraphQL", "REST APIs", "TailwindCSS", "CSS3", "HTML5",
    "Spark", "Snowflake", "Terraform", "Git", "CI/CD", "Linux", "Java", "C++", "Go",
    "Rust", "Machine Learning", "Deep Learning", "Generative AI", "LLMs", "RAG", 
    "Figma", "Three.js", "WebGL", "Vue.js", "Angular", "Express", "Django", "Flask",
    "Data Structures", "Algorithms", "System Design", "Microservices", "NLP", "Computer Vision"
]

def extract_text_from_file(file_path: Path) -> str:
    """Extracts raw text from PDF or text file."""
    path = Path(file_path)
    suffix = path.suffix.lower()
    text = ""
    
    if suffix == ".pdf":
        try:
            import pdfplumber
            with pdfplumber.open(path) as pdf:
                pages_text = [page.extract_text() or "" for page in pdf.pages]
                text = "\n".join(pages_text)
        except Exception as e:
            # Fallback to pdfminer if pdfplumber fails
            try:
                from pdfminer.high_level import extract_text
                text = extract_text(path)
            except Exception as e2:
                print(f"Error extracting PDF: {e2}")
                text = ""
    else:
        # Plain text / fallback
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
        except Exception as e:
            print(f"Error reading text file: {e}")
            text = ""
            
    return text.strip()

def parse_resume_content(raw_text: str) -> dict:
    """
    Extracts only information supported by the supplied resume text.
    Does not invent skills, experience, education, or qualifications.
    """
    text = (raw_text or "").strip()
    lower_text = text.lower()

    if len(text) < 20:
        return {
            "extractedSkills": [],
            "experienceYears": 0,
            "education": "",
            "headline": "Insufficient resume information",
            "resumeScore": 0,
            "strengths": [],
            "suggestedImprovements": [
                "Upload a readable resume containing your actual qualifications, skills, and experience."
            ],
            "missingInfoImpact": "Insufficient text was available to evaluate this resume."
        }

    # 1. Extract only skills explicitly present in the resume.
    extracted_skills = []
    seen = set()

    for raw_syn, canonical in SKILL_SYNONYMS.items():
        pattern = r"\b" + re.escape(raw_syn.lower()) + r"\b"
        if re.search(pattern, lower_text):
            if canonical not in seen:
                seen.add(canonical)
                extracted_skills.append(canonical)

    for skill in ALL_KNOWN_SKILLS:
        pattern = r"\b" + re.escape(skill.lower()) + r"\b"
        if re.search(pattern, lower_text):
            if skill not in seen:
                seen.add(skill)
                extracted_skills.append(skill)

    # 2. Extract experience only when explicitly stated.
    exp_years = 0

    experience_patterns = [
        r"(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?experience",
        r"(?:worked|working|employed)\s+(?:for\s+)?(\d+)\+?\s*(?:years?|yrs?)",
        r"(\d+)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:work|professional)\s+experience",
        r"\bfor\s+(\d+)\+?\s*(?:years?|yrs?)\b"
    ]

    for pattern in experience_patterns:
        years_match = re.search(pattern, lower_text)
        if years_match:
            exp_years = min(40, max(0, int(years_match.group(1))))
            break
    # 3. Extract education only when identifiable.
    education = ""

    education_patterns = [
        r"\b(ph\.?d\.?|doctorate)\b",
        r"\b(master'?s|m\.?tech|m\.?s\.?|mba)\b",
        r"\b(bachelor'?s|b\.?tech|b\.?e\.?|b\.?s\.?|bca|bsc)\b",
        r"\b(diploma|associate degree)\b"
    ]

    for pattern in education_patterns:
        match = re.search(pattern, lower_text)
        if match:
            education = match.group(0)
            break

    # 4. Conservative resume quality evaluation.
    # This measures available resume evidence, not job compatibility.
    quality_score = 0

    if len(text) >= 100:
        quality_score += 20
    if len(text) >= 300:
        quality_score += 10
    if extracted_skills:
        quality_score += min(25, len(extracted_skills) * 5)
    if re.search(r"\b(projects?|portfolio|github)\b", lower_text):
        quality_score += 10
    if re.search(r"\b(experience|internship|employment)\b", lower_text):
        quality_score += 10
    if education:
        quality_score += 10
    if re.search(
        r"\b(reduced|improved|increased|accelerated|deployed|achieved)\b",
        lower_text
    ):
        quality_score += 15

    quality_score = min(100, quality_score)

    # 5. Evidence-based strengths and improvements.
    strengths = []

    if extracted_skills:
        strengths.append(
            f"Identified skills: {', '.join(extracted_skills[:5])}"
        )

    if exp_years > 0:
        strengths.append(
            f"Explicitly stated experience: {exp_years} years"
        )

    if education:
        strengths.append(
            f"Education qualification identified: {education}"
        )

    suggested_improvements = []

    if not extracted_skills:
        suggested_improvements.append(
            "Add your actual technical or professional skills, if applicable."
        )

    if not education:
        suggested_improvements.append(
            "Include your education details if relevant."
        )

    if not re.search(r"\b(projects?|portfolio)\b", lower_text):
        suggested_improvements.append(
            "Include relevant projects or portfolio work, if available."
        )

    if not re.search(
        r"\b(reduced|improved|increased|accelerated|deployed|achieved)\b",
        lower_text
    ):
        suggested_improvements.append(
            "Add measurable outcomes to describe your achievements."
        )

    headline = (
        " | ".join(extracted_skills[:3])
        if extracted_skills
        else "Professional Profile"
    )

    return {
        "extractedSkills": extracted_skills,
        "experienceYears": exp_years,
        "education": education,
        "headline": headline,
        "resumeScore": quality_score,
        "strengths": strengths,
        "suggestedImprovements": suggested_improvements,
        "missingInfoImpact": (
            "Only explicitly identifiable skills and qualifications were extracted. "
            "Missing information was not assumed."
        )
    }

