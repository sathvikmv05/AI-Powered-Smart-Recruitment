"""
Unit Tests for AI Matching & Scoring Engine
Verifies 60/25/15 weight calculation, validation of weight sums, skill normalization, and explainability.
"""

import pytest
from backend.services.ai_matching_service import (
    calculate_job_match,
    validate_scoring_weights,
    normalize_skill,
    normalize_skills_list
)

def test_skill_normalization():
    assert normalize_skill("reactjs") == "React"
    assert normalize_skill("k8s") == "Kubernetes"
    assert normalize_skill("py") == "Python"
    assert normalize_skill("ts") == "TypeScript"
    assert normalize_skill("postgres") == "PostgreSQL"
    
    normalized_list = normalize_skills_list(["reactjs", "React", "k8s", "py"])
    assert "React" in normalized_list
    assert len([s for s in normalized_list if s == "React"]) == 1 # Deduplicated
    assert "Kubernetes" in normalized_list
    assert "Python" in normalized_list

def test_weights_validation_success():
    weights = {"essential": 0.60, "secondary": 0.25, "baseline": 0.15}
    validated = validate_scoring_weights(weights)
    assert validated["essential"] == 0.60
    assert validated["secondary"] == 0.25
    assert validated["baseline"] == 0.15

def test_weights_validation_failure():
    invalid_weights = {"essential": 0.50, "secondary": 0.20, "baseline": 0.10} # Sum = 0.80 != 1.0
    with pytest.raises(ValueError) as excinfo:
        validate_scoring_weights(invalid_weights)
    assert "must sum to 1.0" in str(excinfo.value)

def test_calculate_job_match_full_alignment():
    student_skills = ["React", "TypeScript", "Python", "Node.js", "Docker", "PostgreSQL"]
    job = {
        "company": "Stripe",
        "essentialSkills": ["React", "TypeScript", "Python"],
        "secondarySkills": ["Docker", "PostgreSQL"],
        "screeningThreshold": 75
    }
    # 100% essential (60 pts) + 100% secondary (25 pts) + 100% baseline (15 pts) = 100 pts -> clamped to 99
    match = calculate_job_match(student_skills, job, resume_quality_score=100)
    assert match["score"] >= 95
    assert match["passedThreshold"] is True
    assert match["fitLevel"] == "Strong Match"
    assert match["recommendation"] == "FastTrack"
    assert len(match["essentialMatched"]) == 3
    assert len(match["essentialMissing"]) == 0
    assert len(match["secondaryMatched"]) == 2

def test_calculate_job_match_partial_alignment():
    # Only 1 of 3 essential skills matched, 0 secondary matched, baseline 80%
    student_skills = ["React"]
    job = {
        "company": "Tech Corp",
        "essentialSkills": ["React", "Python", "Kubernetes"],
        "secondarySkills": ["AWS", "Docker"],
        "screeningThreshold": 70
    }
    # essential = 1/3 * 60 = 20 pts
    # secondary = 0/2 * 25 = 0 pts
    # baseline = 80/100 * 15 = 12 pts
    # raw sum = 32 -> clamped to min 35
    match = calculate_job_match(student_skills, job, resume_quality_score=80)
    assert match["score"] <= 55
    assert match["passedThreshold"] is False
    assert "Python" in match["essentialMissing"]
    assert "Kubernetes" in match["essentialMissing"]
    assert len(match["suggestions"]) > 0

def test_explainability_payload():
    student_skills = ["Python", "PyTorch"]
    job = {
        "company": "OpenAI",
        "essentialSkills": ["Python", "PyTorch", "Docker"],
        "secondarySkills": ["Kubernetes", "Redis"],
        "screeningThreshold": 75
    }
    match = calculate_job_match(student_skills, job, resume_quality_score=90)
    assert "weightsApplied" in match
    assert match["weightsApplied"]["essentialWeight"] == "60%"
    assert match["weightsApplied"]["secondaryWeight"] == "25%"
    assert match["weightsApplied"]["baselineWeight"] == "15%"
    assert "evidence" in match
    assert len(match["evidence"]) >= 2
    assert "summary" in match
    assert "OpenAI" in match["summary"]
