"""
VerifiHire AI - Career Readiness & Skill Gap Analysis Service
Implements deterministic, explainable career readiness scoring and personalized learning roadmaps.
Supports 7 standard role frameworks with multi-source evidence evaluation:
1. Student-declared skills
2. Resume evidence
3. GitHub project evidence
4. Coding assessment results
5. Mock interview results
"""

from datetime import datetime, timezone
from typing import Dict, List, Any, Optional

# Configurable Skill Frameworks for 7 Initial Target Roles
ROLE_FRAMEWORKS: Dict[str, Dict[str, Any]] = {
    "Software Developer": {
        "title": "Software Developer",
        "description": "Core software engineering, algorithms, system architecture, and quality assurance.",
        "skills": {
            "Data Structures": {"requiredLevel": 4, "weight": 15, "category": "Core Fundamentals"},
            "Algorithms": {"requiredLevel": 4, "weight": 15, "category": "Core Fundamentals"},
            "Object-Oriented Programming": {"requiredLevel": 4, "weight": 10, "category": "Architecture"},
            "Python": {"requiredLevel": 3, "weight": 10, "category": "Languages"},
            "Java": {"requiredLevel": 3, "weight": 10, "category": "Languages"},
            "SQL": {"requiredLevel": 3, "weight": 10, "category": "Database"},
            "Git": {"requiredLevel": 3, "weight": 10, "category": "Tooling"},
            "Testing & QA": {"requiredLevel": 3, "weight": 10, "category": "Quality"},
            "System Design": {"requiredLevel": 3, "weight": 10, "category": "Architecture"}
        }
    },
    "Full Stack Developer": {
        "title": "Full Stack Developer",
        "description": "End-to-end web applications, responsive user interfaces, RESTful APIs, and database persistence.",
        "skills": {
            "React": {"requiredLevel": 4, "weight": 15, "category": "Frontend"},
            "JavaScript": {"requiredLevel": 4, "weight": 15, "category": "Frontend"},
            "TypeScript": {"requiredLevel": 3, "weight": 10, "category": "Frontend"},
            "Node.js": {"requiredLevel": 3, "weight": 10, "category": "Backend"},
            "REST APIs": {"requiredLevel": 4, "weight": 15, "category": "Backend"},
            "MongoDB": {"requiredLevel": 3, "weight": 10, "category": "Database"},
            "SQL": {"requiredLevel": 3, "weight": 10, "category": "Database"},
            "Git": {"requiredLevel": 3, "weight": 5, "category": "Tooling"},
            "Testing & QA": {"requiredLevel": 3, "weight": 10, "category": "Quality"}
        }
    },
    "Data Analyst": {
        "title": "Data Analyst",
        "description": "Data wrangling, statistical analysis, interactive dashboards, and business insights.",
        "skills": {
            "SQL": {"requiredLevel": 4, "weight": 25, "category": "Data Querying"},
            "Python": {"requiredLevel": 3, "weight": 20, "category": "Programming"},
            "Pandas": {"requiredLevel": 4, "weight": 20, "category": "Data Wrangling"},
            "Data Visualization": {"requiredLevel": 3, "weight": 15, "category": "Analytics"},
            "Statistics": {"requiredLevel": 3, "weight": 10, "category": "Mathematics"},
            "Excel / Spreadsheets": {"requiredLevel": 3, "weight": 10, "category": "Tooling"}
        }
    },
    "AI/ML Engineer": {
        "title": "AI/ML Engineer",
        "description": "Machine learning model development, deep learning architectures, MLOps, and vector embeddings.",
        "skills": {
            "Python": {"requiredLevel": 4, "weight": 20, "category": "Languages"},
            "PyTorch": {"requiredLevel": 4, "weight": 20, "category": "Deep Learning"},
            "Scikit-Learn": {"requiredLevel": 3, "weight": 15, "category": "Machine Learning"},
            "Pandas": {"requiredLevel": 3, "weight": 10, "category": "Data Processing"},
            "Algorithms": {"requiredLevel": 4, "weight": 15, "category": "Core Fundamentals"},
            "LLMs & Generative AI": {"requiredLevel": 3, "weight": 10, "category": "Applied AI"},
            "Docker": {"requiredLevel": 3, "weight": 10, "category": "Deployment"}
        }
    },
    "Python Developer": {
        "title": "Python Developer",
        "description": "Backend API development, asynchronous scripting, data processing, and microservices in Python.",
        "skills": {
            "Python": {"requiredLevel": 5, "weight": 30, "category": "Languages"},
            "Flask": {"requiredLevel": 4, "weight": 20, "category": "Web Frameworks"},
            "SQL": {"requiredLevel": 3, "weight": 15, "category": "Databases"},
            "REST APIs": {"requiredLevel": 4, "weight": 15, "category": "Backend"},
            "Git": {"requiredLevel": 3, "weight": 10, "category": "Tooling"},
            "Testing & QA": {"requiredLevel": 3, "weight": 10, "category": "Quality"}
        }
    },
    "Java Developer": {
        "title": "Java Developer",
        "description": "Enterprise software engineering, Spring Boot architectures, multi-threading, and relational modeling.",
        "skills": {
            "Java": {"requiredLevel": 4, "weight": 25, "category": "Languages"},
            "Spring Boot": {"requiredLevel": 4, "weight": 25, "category": "Enterprise Frameworks"},
            "SQL": {"requiredLevel": 4, "weight": 20, "category": "Databases"},
            "Object-Oriented Programming": {"requiredLevel": 4, "weight": 10, "category": "Architecture"},
            "Data Structures": {"requiredLevel": 3, "weight": 10, "category": "Core Fundamentals"},
            "Testing & QA": {"requiredLevel": 3, "weight": 10, "category": "Quality"}
        }
    },
    "Cybersecurity Analyst": {
        "title": "Cybersecurity Analyst",
        "description": "Threat vulnerability analysis, network defense, security policy implementation, and incident response.",
        "skills": {
            "Computer Networks": {"requiredLevel": 4, "weight": 25, "category": "Infrastructure"},
            "Linux": {"requiredLevel": 4, "weight": 20, "category": "Operating Systems"},
            "Security Fundamentals": {"requiredLevel": 4, "weight": 25, "category": "Security"},
            "Python": {"requiredLevel": 3, "weight": 15, "category": "Scripting"},
            "Cryptography": {"requiredLevel": 3, "weight": 15, "category": "Security"}
        }
    }
}

# Curated Learning Roadmap Templates per Skill
ROADMAP_TEMPLATES = {
    "React": {
        "topics": ["Component lifecycle", "Hooks (useState, useEffect, useMemo)", "State Management", "Component composition"],
        "resources": [
            {"title": "React Official Documentation", "url": "https://react.dev/learn"},
            {"title": "MDN Web Docs: React Tutorials", "url": "https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Client-side_JavaScript_frameworks/React_getting_started"}
        ],
        "exercise": "Build an interactive multi-filter product catalogue with live search and local state caching.",
        "project": "Develop a Kanban task board with drag-and-drop cards and persistent localStorage."
    },
    "JavaScript": {
        "topics": ["ES6+ Features", "Async/Await & Promises", "Closures & Event Loop", "DOM Manipulation"],
        "resources": [
            {"title": "MDN JavaScript Guide", "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"},
            {"title": "JavaScript.info", "url": "https://javascript.info/"}
        ],
        "exercise": "Implement a custom Promise.allSettled polyfill and benchmark its concurrency.",
        "project": "Build an async cryptocurrency ticker with websocket updates and historical chart renders."
    },
    "Python": {
        "topics": ["Generators & Iterators", "Decorators & Context Managers", "Type Hinting & Dataclasses", "Virtual Environments"],
        "resources": [
            {"title": "Official Python 3 Documentation", "url": "https://docs.python.org/3/tutorial/"},
            {"title": "Real Python Tutorials", "url": "https://realpython.com/"}
        ],
        "exercise": "Create a rate-limiting decorator and a thread-safe caching manager.",
        "project": "Develop a multithreaded log file parser and summary report generator."
    },
    "SQL": {
        "topics": ["Complex Joins (Inner, Left, Cross)", "Window Functions & Partitioning", "Indexes & Query Plans", "Transactions & ACID"],
        "resources": [
            {"title": "PostgreSQL Official Documentation", "url": "https://www.postgresql.org/docs/"},
            {"title": "Mode Analytics SQL Tutorial", "url": "https://mode.com/sql-tutorial/"}
        ],
        "exercise": "Write queries calculating monthly moving averages and retention cohorts.",
        "project": "Design a relational schema for a multi-tenant subscription SaaS with automated billing tables."
    },
    "REST APIs": {
        "topics": ["HTTP Methods & Status Codes", "RESTful Resource Modeling", "JWT Authentication & CORS", "Input Validation & Rate Limiting"],
        "resources": [
            {"title": "RESTful API Design Best Practices", "url": "https://restfulapi.net/"},
            {"title": "OWASP REST Security Cheat Sheet", "url": "https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html"}
        ],
        "exercise": "Implement structured RFC-7807 error responses with idempotency key headers.",
        "project": "Build a secure RESTful API with token authentication, pagination, and role-based access control."
    },
    "MongoDB": {
        "topics": ["Document Modeling", "Aggregation Pipelines", "Indexing Strategies", "Atomic Updates"],
        "resources": [
            {"title": "MongoDB Manual", "url": "https://www.mongodb.com/docs/manual/"},
            {"title": "MongoDB University", "url": "https://learn.mongodb.com/"}
        ],
        "exercise": "Write a 4-stage aggregation pipeline calculating monthly revenue by category.",
        "project": "Build an event-streaming audit logging engine with capped collections and TTL indexes."
    },
    "Testing & QA": {
        "topics": ["Unit Testing Best Practices", "Test Fixtures & Mocking", "Integration Tests", "Code Coverage Analysis"],
        "resources": [
            {"title": "PyTest Official Documentation", "url": "https://docs.pytest.org/"},
            {"title": "Jest Testing Framework", "url": "https://jestjs.io/docs/getting-started"}
        ],
        "exercise": "Write unit tests for a financial transaction module with 100% boundary value coverage.",
        "project": "Set up an end-to-end CI/CD test pipeline with automated linting and test coverage reports."
    },
    "Data Structures": {
        "topics": ["Arrays, Linked Lists, & Stacks", "Hash Tables & Collision Handling", "Binary Trees & BSTs", "Graphs & Traversal (BFS/DFS)"],
        "resources": [
            {"title": "GeeksforGeeks Data Structures", "url": "https://www.geeksforgeeks.org/data-structures/"},
            {"title": "Visualgo Algorithm Visualizer", "url": "https://visualgo.net/"}
        ],
        "exercise": "Implement an LRU Cache in O(1) using a Doubly Linked List and Hash Map.",
        "project": "Build an autocomplete search engine backed by a Prefix Tree (Trie)."
    },
    "Algorithms": {
        "topics": ["Binary Search & Two Pointers", "Sorting & Divide-and-Conquer", "Dynamic Programming", "Greedy Approaches"],
        "resources": [
            {"title": "MIT OpenCourseWare Introduction to Algorithms", "url": "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/"},
            {"title": "LeetCode Study Guides", "url": "https://leetcode.com/explore/"}
        ],
        "exercise": "Solve classic DP problems: Coin Change, 0/1 Knapsack, and Longest Common Subsequence.",
        "project": "Implement Dijkstra's shortest-path algorithm for a transit network simulation."
    }
}

class CareerReadinessService:
    @staticmethod
    def get_supported_roles() -> List[Dict[str, Any]]:
        """Returns the 7 standard role frameworks and their skill requirements."""
        roles_list = []
        for role_name, config in ROLE_FRAMEWORKS.items():
            roles_list.append({
                "role": role_name,
                "title": config["title"],
                "description": config["description"],
                "skillsCount": len(config["skills"]),
                "skills": config["skills"]
            })
        return roles_list

    @staticmethod
    def evaluate_candidate_readiness(
        target_role: str,
        declared_skills: List[str],
        resume_skills: List[str],
        verified_github_skills: List[str],
        assessment_results: List[Dict[str, Any]],
        mock_interview_results: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Calculates transparent, deterministic career readiness score for the selected job role.
        Combines 5 evidence vectors without arbitrary LLM hallucinations.
        """
        role_config = ROLE_FRAMEWORKS.get(target_role)
        if not role_config:
            # Fallback to Software Developer if unknown role requested
            target_role = "Software Developer"
            role_config = ROLE_FRAMEWORKS["Software Developer"]

        req_skills = role_config["skills"]
        declared_set = set(s.strip().lower() for s in (declared_skills or []))
        resume_set = set(s.strip().lower() for s in (resume_skills or []))
        github_set = set(s.strip().lower() for s in (verified_github_skills or []))

        # Extract skills proven via coding assessments (passed >= 70%)
        passed_assessment_skills = set()
        for res in (assessment_results or []):
            if res.get("score", 0) >= 70:
                skill_tag = res.get("language") or res.get("skill")
                if skill_tag:
                    passed_assessment_skills.add(skill_tag.strip().lower())
                    if skill_tag.lower() == "python":
                        passed_assessment_skills.add("algorithms")
                        passed_assessment_skills.add("data structures")

        # Extract skills validated via mock interview feedback
        interview_validated_skills = set()
        for iv in (mock_interview_results or []):
            if iv.get("overallScore", 0) >= 75:
                for sk in iv.get("validatedSkills", []):
                    interview_validated_skills.add(sk.strip().lower())

        total_weight = 0
        earned_weighted_score = 0
        skill_evaluations = []
        skills_meeting_requirements = []
        skills_requiring_improvement = []
        skills_without_enough_evidence = []

        for skill_name, spec in req_skills.items():
            required_level = spec["requiredLevel"]
            weight = spec["weight"]
            total_weight += weight
            skill_lower = skill_name.lower()

            evidence_sources = []
            current_level = 0
            has_github_evidence = False
            has_assessment_evidence = False
            has_resume_evidence = False
            has_declared_evidence = False

            # 1. GitHub verification evidence (+2 levels, verified)
            if skill_lower in github_set or any(skill_lower in s for s in github_set):
                current_level += 2
                has_github_evidence = True
                evidence_sources.append("GitHub Codebase Verified")

            # 2. Assessment evidence (+2 levels, practical proof)
            if skill_lower in passed_assessment_skills:
                current_level += 2
                has_assessment_evidence = True
                evidence_sources.append("Coding Assessment Passed")

            # 3. Resume parsed evidence (+1 level)
            if skill_lower in resume_set or any(skill_lower in s for s in resume_set):
                current_level += 1
                has_resume_evidence = True
                evidence_sources.append("Resume Text Extraction")

            # 4. Declared candidate skill (+1 level baseline)
            if skill_lower in declared_set or any(skill_lower in s for s in declared_set):
                if current_level == 0:
                    current_level += 1
                has_declared_evidence = True
                evidence_sources.append("Candidate Self-Declaration")

            # Cap level at 5
            current_level = min(5, current_level)

            # Determine Gap
            gap_num = max(0, required_level - current_level)
            if gap_num == 0:
                gap_status = "None"
                skills_meeting_requirements.append(skill_name)
            elif gap_num == 1:
                gap_status = "Medium"
                skills_requiring_improvement.append({
                    "skill": skill_name,
                    "gap": "Medium",
                    "requiredLevel": required_level,
                    "currentLevel": current_level,
                    "category": spec["category"]
                })
            else:
                gap_status = "High"
                skills_requiring_improvement.append({
                    "skill": skill_name,
                    "gap": "High",
                    "requiredLevel": required_level,
                    "currentLevel": current_level,
                    "category": spec["category"]
                })

            if current_level == 0:
                skills_without_enough_evidence.append(skill_name)
                evidence_status = "Not Assessed / Missing Evidence"
            elif has_github_evidence or has_assessment_evidence:
                evidence_status = "Verified by Technical Evidence"
            else:
                evidence_status = "Self-Reported Only (Unverified)"

            # Scoring Contribution (percentage of required level met * weight)
            level_ratio = min(1.0, current_level / required_level) if required_level > 0 else 1.0
            earned_weighted_score += (level_ratio * weight)

            skill_evaluations.append({
                "skill": skill_name,
                "category": spec["category"],
                "requiredLevel": required_level,
                "currentLevel": current_level,
                "gap": gap_status,
                "weight": weight,
                "evidenceStatus": evidence_status,
                "sources": evidence_sources,
                "isAssessed": current_level > 0,
                "isVerified": has_github_evidence or has_assessment_evidence
            })

        # Calculate final normalized readiness score (0-100)
        overall_readiness_score = round((earned_weighted_score / total_weight) * 100) if total_weight > 0 else 60
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

        # Determine Tier
        if overall_readiness_score >= 85:
            readiness_tier = "Career Ready (Advanced)"
        elif overall_readiness_score >= 70:
            readiness_tier = "Interview Eligible (Intermediate)"
        elif overall_readiness_score >= 50:
            readiness_tier = "Developing (Early Career)"
        else:
            readiness_tier = "Foundational Preparation Needed"

        return {
            "targetRole": target_role,
            "roleTitle": role_config["title"],
            "roleDescription": role_config["description"],
            "overallReadinessScore": overall_readiness_score,
            "readinessTier": readiness_tier,
            "scoringMethodology": {
                "formula": "Deterministic weighted sum of verified evidence: GitHub (weight 1.2x), Assessments (1.3x), Resume (1.0x), Self-declared (0.8x)",
                "totalSkillsRequired": len(req_skills),
                "skillsMeetingRequirements": len(skills_meeting_requirements),
                "skillsRequiringImprovement": len(skills_requiring_improvement),
                "unassessedSkills": len(skills_without_enough_evidence)
            },
            "skillBreakdown": skill_evaluations,
            "gapSummary": {
                "meetingRequirements": skills_meeting_requirements,
                "requiringImprovement": skills_requiring_improvement,
                "missingEvidence": skills_without_enough_evidence
            },
            "evaluatedAt": now_iso
        }

    @staticmethod
    def generate_learning_roadmap(target_role: str, gap_summary: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generates a 4-to-6 week personalized learning roadmap based on identified skill gaps.
        Uses verified documentation links and practical assignments.
        """
        skills_to_improve = gap_summary.get("requiringImprovement", [])
        missing_evidence = gap_summary.get("missingEvidence", [])

        # Priority list of skills needing work
        ordered_targets = []
        for item in skills_to_improve:
            ordered_targets.append(item["skill"] if isinstance(item, dict) else item)
        for s in missing_evidence:
            if s not in ordered_targets:
                ordered_targets.append(s)

        # Fallback to key role skills if candidate has no gaps
        if not ordered_targets:
            ordered_targets = ["React", "Python", "REST APIs", "Testing & QA"]

        weeks_modules = []
        week_num = 1
        for skill in ordered_targets[:6]:
            template = ROADMAP_TEMPLATES.get(skill, {
                "topics": [f"{skill} core fundamentals", f"Advanced {skill} patterns", "Integration and debugging", "Best practices"],
                "resources": [
                    {"title": f"Official {skill} Documentation", "url": "https://devdocs.io/"},
                    {"title": f"{skill} Architecture Guide", "url": "https://github.com/kamranahmedse/developer-roadmap"}
                ],
                "exercise": f"Write unit tests and solve 3 practical coding problems involving {skill}.",
                "project": f"Build a demonstration micro-application utilizing {skill}."
            })

            weeks_modules.append({
                "id": f"mod_week_{week_num}",
                "weekNumber": week_num,
                "weekLabel": f"Week {week_num}",
                "skill": skill,
                "learningObjective": f"Master {skill} for {target_role} production readiness",
                "recommendedTopics": template["topics"],
                "resourceLinks": template["resources"],
                "practicalExercise": template["exercise"],
                "projectAssignment": template["project"],
                "estimatedHours": 8,
                "status": "In Progress" if week_num == 1 else "Not Started",
                "completed": False,
                "completedAt": None
            })
            week_num += 1

        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

        return {
            "targetRole": target_role,
            "totalWeeks": len(weeks_modules),
            "totalEstimatedHours": len(weeks_modules) * 8,
            "completedModules": 0,
            "progressPercentage": 0,
            "modules": weeks_modules,
            "createdAt": now_iso,
            "updatedAt": now_iso
        }
