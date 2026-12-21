"""Regression coverage for resume evidence extraction and deterministic ATS scoring."""

import pytest

from backend.services.ai_matching_service import (
    calculate_detailed_fit_score,
    calculate_job_match,
)
from backend.services.resume_parser_service import (
    extract_text_from_file,
    parse_resume_content,
)


def _job(essential, secondary=None, threshold=70):
    return {
        "company": "Example Co",
        "essentialSkills": essential,
        "secondarySkills": secondary or [],
        "screeningThreshold": threshold,
    }


def test_scenario_a_full_match_scores_high():
    match = calculate_job_match(
        ["Python", "React", "Docker", "PostgreSQL"],
        _job(["Python", "React"], ["Docker", "PostgreSQL"]),
        100,
    )
    assert match["score"] == 100
    assert match["essentialScore"] == 60
    assert match["secondaryScore"] == 25


def test_scenario_b_misses_secondary_but_keeps_high_skill_match():
    match = calculate_job_match(
        ["Python", "React", "Docker"],
        _job(["Python", "React"], ["Docker", "PostgreSQL"]),
        100,
    )
    assert match["score"] == 88
    assert match["score"] < 100


def test_scenario_c_few_relevant_skills_is_moderate_or_low():
    match = calculate_job_match(
        ["Python"],
        _job(["Python", "React", "Node.js"], ["Docker", "AWS"]),
        80,
    )
    assert 0 <= match["score"] <= 55


def test_scenario_d_no_relevant_skills_is_low():
    match = calculate_job_match(
        ["Cooking"],
        _job(["Python", "React"], ["Docker"]),
        100,
    )
    assert match["score"] == 15


def test_scenario_e_unrelated_resume_is_very_low():
    match = calculate_job_match(
        ["Salesforce", "Excel"],
        _job(["Python", "React"], ["Docker"]),
        80,
    )
    assert match["score"] <= 15


def test_scenario_f_excellent_format_without_skills_is_low():
    match = calculate_job_match(
        [],
        _job(["Python", "React"], ["Docker"]),
        100,
    )
    assert match["score"] == 15


def test_scenario_g_poor_formatting_reduces_quality_but_not_skill_match():
    good = calculate_job_match(
        ["Python", "React"], _job(["Python", "React"]), 100
    )
    poor = calculate_job_match(
        ["Python", "React"], _job(["Python", "React"]), 20
    )
    assert good["score"] == 75
    assert poor["score"] == 63
    assert poor["essentialScore"] == good["essentialScore"]


def test_scenario_h_missing_education_and_experience_not_invented():
    result = calculate_detailed_fit_score(
        {"skills": ["Python"], "resumeScore": 0},
        _job(["Python"], [], threshold=70),
    )
    assert result["dimensions"]["experienceMatch"] == 0
    assert result["dimensions"]["educationMatch"] == 0
    assert result["dimensions"]["projectsMatch"] == 0


def test_scenario_i_empty_job_categories_receive_no_free_points():
    match = calculate_job_match(["Python"], _job([], []), 100)
    assert match["score"] == 15
    assert match["essentialScore"] == 0
    assert match["secondaryScore"] == 0


def test_scenario_j_duplicate_skills_do_not_inflate_score():
    match = calculate_job_match(
        ["Python", "python", "PYTHON", "React", "reactjs"],
        _job(["Python", "React"], []),
        100,
    )
    assert match["score"] == 75
    assert match["matchedSkills"] == ["Python", "React"]


@pytest.mark.parametrize(
    ("skills", "essential", "secondary"),
    [
        (["Python", "SQL", "Tableau"], ["Python", "SQL"], ["Tableau"]),
        (["Salesforce", "Excel"], ["Salesforce"], ["Excel"]),
        (["Recruitment", "HRIS"], ["Recruitment"], ["HRIS"]),
        (["QuickBooks", "Accounting"], ["QuickBooks"], ["Accounting"]),
        (["SEO", "Google Analytics"], ["SEO"], ["Google Analytics"]),
        (["Zendesk", "Customer Support"], ["Zendesk"], ["Customer Support"]),
    ],
)
def test_different_industries_use_same_deterministic_rules(
    skills, essential, secondary
):
    job = _job(essential, secondary)
    first = calculate_job_match(skills, job, 80)
    second = calculate_job_match(skills, job, 80)
    assert first == second
    assert first["score"] >= 85


def test_parser_extracts_evidence_without_inventing_missing_fields():
    text = """
    Alex Rivera
    alex.rivera@example.com | +1 555 123 4567

    Professional Summary
    Data analyst with communication and leadership skills.

    Skills
    PYTHON, SQL, Tableau, Excel

    Experience
    Data Analyst - 2021-2024
    3 years of experience

    Education
    Bachelor of Science - University of Mumbai - 2021

    Projects
    Sales dashboard

    Certifications
    Google Data Analytics
    """
    parsed = parse_resume_content(text)
    assert parsed["fullName"] == "Alex Rivera"
    assert parsed["email"] == "alex.rivera@example.com"
    assert parsed["phone"] == "+1 555 123 4567"
    assert set(parsed["technicalSkills"]) == {"Python", "SQL", "Tableau", "Excel"}
    assert parsed["softSkills"] == ["Communication", "Leadership"]
    assert parsed["experienceYears"] == 3
    assert parsed["degree"] == "Bachelor of Science"
    assert parsed["college"] == "University of Mumbai"
    assert parsed["graduationYear"] == "2021"
    assert parsed["projects"] == ["Sales dashboard"]
    assert parsed["certifications"] == ["Google Data Analytics"]


def test_parser_does_not_treat_ordinary_words_as_skills():
    parsed = parse_resume_content(
        "I go to work and use communication skills every day."
    )
    assert "Go" not in parsed["extractedSkills"]


def test_parser_calculates_duration_only_from_experience_section():
    parsed = parse_resume_content(
        "Experience\nSoftware Engineer - 2021 to Present\n"
        "Education\nBachelor of Science - 2020"
    )
    assert parsed["experienceYears"] >= 5
    assert parsed["graduationYear"] == "2020"


def test_parser_malformed_resume_returns_safe_defaults():
    parsed = parse_resume_content("not a resume")
    assert parsed["resumeScore"] == 0
    assert parsed["extractedSkills"] == []
    assert parsed["education"] == ""


def test_docx_resume_text_extraction(tmp_path):
    docx = pytest.importorskip("docx")
    document = docx.Document()
    document.add_paragraph("Taylor Morgan")
    document.add_paragraph("Skills: Python, SQL")
    path = tmp_path / "resume.docx"
    document.save(path)

    text = extract_text_from_file(path)
    assert "Taylor Morgan" in text
    assert "Skills: Python, SQL" in text
