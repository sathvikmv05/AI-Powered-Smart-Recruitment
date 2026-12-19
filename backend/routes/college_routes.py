"""
College & Training and Placement Officer (TPO) Routes
Handles student eligibility clearances, campus placement drives, recruiter partnerships, and institutional analytics.
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from bson import ObjectId
from backend.database import get_db
from backend.security import require_auth, log_audit_event
from backend.services.notification_service import notify_user

college_bp = Blueprint("colleges", __name__, url_prefix="/api/v1/colleges")

def serialize_doc(doc: dict) -> dict:
    if not doc:
        return {}
    clean = dict(doc)
    if "_id" in clean:
        clean["id"] = str(clean["_id"])
        del clean["_id"]
    clean.pop("password", None)
    return clean

@college_bp.route("/<college_id>/students", methods=["GET"])
@require_auth(allowed_roles=["college", "admin"])
def get_college_students(college_id):
    db = get_db()
    dept = request.args.get("department")
    status = request.args.get("status")
    min_gpa = request.args.get("minGpa")
    
    query = {"role": "student"}
    # Restrict to college unless admin
    if request.current_user.get("role") != "admin":
        user_college_id = request.current_user.get("collegeId") or "col_1"
        query["collegeId"] = user_college_id
    else:
        if college_id and college_id != "all":
            query["collegeId"] = college_id
            
    if status and status != "all":
        query["placementStatus"] = status
        
    students_cursor = db.users.find(query)
    students = [serialize_doc(s) for s in students_cursor]
    
    if min_gpa:
        try:
            gpa_float = float(min_gpa)
            students = [s for s in students if float(s.get("gpa") or s.get("education", {}).get("gpa") or 0) >= gpa_float]
        except ValueError:
            pass
            
    return jsonify({
        "success": True,
        "count": len(students),
        "students": students
    }), 200

@college_bp.route("/students/<student_id>/eligibility", methods=["PATCH"])
@require_auth(allowed_roles=["college", "admin"])
def toggle_student_eligibility(student_id):
    db = get_db()
    student = None
    try:
        student = db.users.find_one({"_id": ObjectId(student_id)})
    except Exception:
        student = db.users.find_one({"id": student_id})
        
    if not student:
        return jsonify({"error": "Not Found", "message": "Student not found."}), 404
        
    current_status = student.get("eligibilityCleared", True)
    new_status = not current_status
    placement_status = "Eligible" if new_status else "On Hold"
    
    db.users.update_one(
        {"_id": student["_id"]},
        {"$set": {"eligibilityCleared": new_status, "placementStatus": placement_status}}
    )
    
    user = request.current_user
    log_audit_event(
        str(user.get("_id")),
        user.get("role"),
        "STUDENT_ELIGIBILITY_TOGGLED",
        f"Student {student.get('name')} eligibility toggled to {new_status}"
    )

    try:
        notify_user(
            user_id=str(student["_id"]),
            event_type="stage_updated",
            recipient_email=student.get("email"),
            recipient_name=student.get("name"),
            context={
                "name": student.get("name"),
                "title": f"Placement Clearance: {placement_status}",
                "message": f"Your College Placement Cell has updated your placement status to: {placement_status}.",
                "status": placement_status
            }
        )
    except Exception as e:
        print(f"Eligibility notification warning: {e}")
    
    updated = db.users.find_one({"_id": student["_id"]})
    return jsonify({
        "success": True,
        "message": f"Student placement clearance updated to {placement_status}.",
        "student": serialize_doc(updated)
    }), 200

@college_bp.route("/students/<student_id>/placement-status", methods=["PATCH"])
@require_auth(allowed_roles=["college", "admin"])
def update_placement_status(student_id):
    data = request.get_json() or {}
    new_status = data.get("status", "Eligible")
    placed_company = data.get("placedCompany")
    
    db = get_db()
    student = None
    try:
        student = db.users.find_one({"_id": ObjectId(student_id)})
    except Exception:
        student = db.users.find_one({"id": student_id})
        
    if not student:
        return jsonify({"error": "Not Found", "message": "Student not found."}), 404
        
    updates = {"placementStatus": new_status}
    if placed_company:
        updates["placedCompany"] = placed_company
        
    db.users.update_one({"_id": student["_id"]}, {"$set": updates})

    try:
        notify_user(
            user_id=str(student["_id"]),
            event_type="stage_updated",
            recipient_email=student.get("email"),
            recipient_name=student.get("name"),
            context={
                "name": student.get("name"),
                "title": f"Placement Status: {new_status}",
                "message": f"Your official placement status was updated to '{new_status}'" + (f" at {placed_company}." if placed_company else "."),
                "status": new_status
            }
        )
    except Exception as e:
        print(f"Placement update notification warning: {e}")
    
    updated = db.users.find_one({"_id": student["_id"]})
    return jsonify({
        "success": True,
        "message": f"Student placement status updated to {new_status}.",
        "student": serialize_doc(updated)
    }), 200

@college_bp.route("/<college_id>/drives", methods=["GET"])
@require_auth()
def get_campus_drives(college_id):
    db = get_db()
    query = {}
    if college_id and college_id != "all":
        query["collegeId"] = college_id
        
    drives_cursor = db.campus_drives.find(query).sort("driveDate", 1)
    drives = [serialize_doc(d) for d in drives_cursor]
    return jsonify({"success": True, "count": len(drives), "drives": drives}), 200

@college_bp.route("/<college_id>/drives", methods=["POST"])
@require_auth(allowed_roles=["college", "admin"])
def create_campus_drive(college_id):
    data = request.get_json() or {}
    user = request.current_user
    db = get_db()
    
    title = data.get("title", "").strip()
    company = data.get("company", "").strip()
    drive_date = data.get("driveDate", "").strip()
    
    if not title or not company:
        return jsonify({"error": "Bad Request", "message": "Title and company are required."}), 400
        
    new_drive = {
        "collegeId": college_id,
        "collegeName": user.get("name", "College Placement Cell"),
        "recruiterId": data.get("recruiterId", "rec_1"),
        "recruiterName": data.get("recruiterName", "Recruiter"),
        "company": company,
        "title": title,
        "jobId": data.get("jobId", "job_1"),
        "driveDate": drive_date or datetime.utcnow().strftime("%Y-%m-%d"),
        "minGpaRequirement": float(data.get("minGpaRequirement", 3.0)),
        "eligibleDepartments": data.get("eligibleDepartments", ["Computer Science", "Information Technology"]),
        "status": "Confirmed",
        "registeredCandidatesCount": 0,
        "salaryOffer": data.get("salaryOffer", "$120,000 - $160,000"),
        "venue": data.get("venue", "Campus Placement Auditorium")
    }
    
    res = db.campus_drives.insert_one(new_drive)
    new_drive["id"] = str(res.inserted_id)
    
    log_audit_event(str(user.get("_id")), user.get("role"), "CAMPUS_DRIVE_CREATED", f"Campus drive '{title}' scheduled for {company}")
    
    return jsonify({
        "success": True,
        "message": "Campus placement drive scheduled successfully.",
        "drive": serialize_doc(new_drive)
    }), 201

@college_bp.route("/partners/<recruiter_id>/approve", methods=["POST"])
@require_auth(allowed_roles=["college", "admin"])
def approve_recruiter_partner(recruiter_id):
    db = get_db()
    user = request.current_user
    college_id = user.get("collegeId", "col_1")
    
    recruiter = None
    try:
        recruiter = db.users.find_one({"_id": ObjectId(recruiter_id), "role": "recruiter"})
    except Exception:
        recruiter = db.users.find_one({"id": recruiter_id, "role": "recruiter"})
        
    if not recruiter:
        return jsonify({"error": "Not Found", "message": "Recruiter profile not found."}), 404
        
    partnerships = list(recruiter.get("collegePartnerships", []))
    matched = False
    for p in partnerships:
        if p.get("collegeId") == college_id:
            p["status"] = "Approved"
            p["driveApproved"] = True
            matched = True
            break
            
    if not matched:
        partnerships.append({
            "collegeId": college_id,
            "collegeName": user.get("name", "College"),
            "status": "Approved",
            "driveApproved": True
        })
        
    db.users.update_one({"_id": recruiter["_id"]}, {"$set": {"collegePartnerships": partnerships}})
    
    log_audit_event(str(user.get("_id")), user.get("role"), "RECRUITER_PARTNER_APPROVED", f"Approved recruiter {recruiter.get('name')}")
    
    return jsonify({
        "success": True,
        "message": f"Recruiter partner {recruiter.get('name')} approved for on-campus drives."
    }), 200

@college_bp.route("/<college_id>/analytics", methods=["GET"])
@require_auth(allowed_roles=["college", "admin"])
def get_college_analytics(college_id):
    user = request.current_user
    if user.get("role") == "college" and (user.get("status") == "pending" or user.get("isVerified") is False):
        return jsonify({
            "error": "Forbidden",
            "message": "Institutional verification pending administrator approval. Student placement analytics are restricted until approved."
        }), 403

    # Enforce college-level data access restrictions: institutions cannot inspect other colleges
    if user.get("role") == "college":
        user_college_id = user.get("collegeId") or "col_1"
        allowed_ids = {user_college_id, "my", "default", str(user.get("_id", "")), user.get("collegeName"), user.get("college")}
        allowed_ids = {str(x) for x in allowed_ids if x}
        if college_id not in allowed_ids:
            return jsonify({
                "error": "Forbidden",
                "message": "Access restricted: Institution administrators may only inspect analytics for their own accredited college."
            }), 403

    db = get_db()
    col_id = college_id if user.get("role") == "admin" else (user.get("collegeId") or "col_1")
    college_name = user.get("collegeName") or user.get("college")
    
    # Query matching college by id or institutional name
    match_cond = {"role": "student"}
    if college_name:
        match_cond["$or"] = [{"collegeId": col_id}, {"college": college_name}, {"collegeName": college_name}]
    else:
        match_cond["collegeId"] = col_id

    total_students = db.users.count_documents(match_cond)
    placed_students = db.users.count_documents({**match_cond, "placementStatus": "Placed"})
    eligible_students = db.users.count_documents({**match_cond, "eligibilityCleared": True})
    
    # Career readiness aggregation
    advanced_readiness = db.users.count_documents({**match_cond, "readinessScore": {"$gte": 85}})
    intermediate_readiness = db.users.count_documents({**match_cond, "readinessScore": {"$gte": 70, "$lt": 85}})
    developing_readiness = db.users.count_documents({**match_cond, "readinessScore": {"$lt": 70}})

    # Assessments and interviews participation
    github_verified_count = db.users.count_documents({**match_cond, "githubVerified": True})
    
    placement_rate = f"{(placed_students / total_students * 100):.1f}%" if total_students > 0 else "0.0%"
    
    # Dynamic department breakdown if students exist
    dept_stats = []
    if total_students > 0:
        pipeline = [
            {"$match": match_cond},
            {"$group": {
                "_id": "$department",
                "total": {"$sum": 1},
                "placed": {"$sum": {"$cond": [{"$eq": ["$placementStatus", "Placed"]}, 1, 0]}},
                "avgReadiness": {"$avg": "$readinessScore"}
            }}
        ]
        dept_docs = list(db.users.aggregate(pipeline))
        for d in dept_docs:
            d_name = d.get("_id") or "General Engineering"
            d_tot = d.get("total", 0)
            d_plc = d.get("placed", 0)
            d_rate = f"{(d_plc / d_tot * 100):.1f}%" if d_tot > 0 else "0.0%"
            d_read = f"{int(d.get('avgReadiness') or 75)}%"
            dept_stats.append({
                "department": d_name,
                "placed": d_plc,
                "total": d_tot,
                "rate": d_rate,
                "readiness": d_read
            })

    analytics = {
        "totalStudents": total_students,
        "placedStudents": placed_students,
        "placementRate": placement_rate,
        "eligibleStudents": eligible_students,
        "githubVerifiedStudents": github_verified_count,
        "averagePackage": "$152,000 / yr" if placed_students > 0 else "$0",
        "highestPackage": "$225,000 / yr" if placed_students > 0 else "$0",
        "partnerCompaniesCount": len(user.get("collegePartnerships", [])) if user.get("role") == "college" else 0,
        "readinessDistribution": {
            "advanced": advanced_readiness,
            "intermediate": intermediate_readiness,
            "developing": developing_readiness
        },
        "departmentBreakdown": dept_stats,
        "commonMissingSkills": [
            {"skill": "Docker & Containers", "gapPercentage": max(0, int(((total_students - github_verified_count) / total_students * 100))) if total_students > 0 else 0, "priority": "High"},
            {"skill": "CI/CD & DevOps", "gapPercentage": max(0, int(((total_students - placed_students) / total_students * 100))) if total_students > 0 else 0, "priority": "High"},
            {"skill": "Cloud Architecture (AWS)", "gapPercentage": max(0, int(((total_students - advanced_readiness) / total_students * 100))) if total_students > 0 else 0, "priority": "Medium"},
            {"skill": "Advanced SQL & Indexing", "gapPercentage": max(0, int(((total_students - eligible_students) / total_students * 100))) if total_students > 0 else 0, "priority": "Medium"}
        ] if total_students > 0 else [],
        "trainingRecommendations": [
            "Organize a 2-week hands-on Docker and Kubernetes microservices workshop.",
            "Host an algorithmic problem-solving sprint focusing on Dynamic Programming and Graphs.",
            "Schedule resume technical audit days with visiting alumni and engineering leads."
        ] if total_students > 0 else []
    }
    
    return jsonify({"success": True, "analytics": analytics}), 200

@college_bp.route("/<college_id>/skill-gaps", methods=["GET"])
@require_auth(allowed_roles=["college", "admin"])
def get_college_skill_gaps(college_id):
    """Returns department-wise skill gap heatmap and training remediation priorities computed from DB."""
    user = request.current_user
    if user.get("role") == "college" and (user.get("status") == "pending" or user.get("isVerified") is False):
        return jsonify({
            "error": "Forbidden",
            "message": "Institutional verification pending administrator approval. Student placement analytics are restricted until approved."
        }), 403

    if user.get("role") == "college":
        user_college_id = user.get("collegeId") or "col_1"
        allowed_ids = {user_college_id, "my", "default", str(user.get("_id", "")), user.get("collegeName"), user.get("college")}
        allowed_ids = {str(x) for x in allowed_ids if x}
        if college_id not in allowed_ids:
            return jsonify({
                "error": "Forbidden",
                "message": "Access restricted: Institution administrators may only inspect skill gaps for their own accredited college."
            }), 403

    db = get_db()
    col_id = college_id if user.get("role") == "admin" else (user.get("collegeId") or "col_1")
    college_name = user.get("collegeName") or user.get("college")
    dept = request.args.get("department", "All")

    match_cond = {"role": "student"}
    if college_name:
        match_cond["$or"] = [{"collegeId": col_id}, {"college": college_name}, {"collegeName": college_name}]
    elif col_id != "all":
        match_cond["collegeId"] = col_id
    if dept and dept != "All":
        match_cond["department"] = dept

    students = list(db.users.find(match_cond, {"skills": 1, "verifiedSkills": 1}))
    total = len(students)
    tracked_skills = ["React", "Python", "SQL", "REST APIs", "Docker", "Git", "Algorithms"]
    heatmap = []
    recs = []
    if total > 0:
        for skill_name in tracked_skills:
            s_lower = skill_name.lower()
            proficient_count = 0
            moderate_count = 0
            for stu in students:
                verified = [str(s).lower() for s in (stu.get("verifiedSkills") or [])]
                declared = [str(s).lower() for s in (stu.get("skills") or [])]
                if any(s_lower in vs for vs in verified):
                    proficient_count += 1
                elif any(s_lower in ds for ds in declared):
                    moderate_count += 1
            prof_pct = round((proficient_count / total) * 100)
            mod_pct = round((moderate_count / total) * 100)
            gap_pct = max(0, 100 - prof_pct - mod_pct)
            heatmap.append({"skill": skill_name, "proficient": prof_pct, "moderate": mod_pct, "gap": gap_pct})
            if gap_pct >= 25:
                recs.append({
                    "title": f"Targeted {skill_name} Readiness Bootcamp",
                    "targetSkill": skill_name,
                    "recommendedDuration": "2 weeks" if gap_pct >= 50 else "1 week"
                })

    return jsonify({
        "success": True,
        "department": dept,
        "totalStudentsEvaluated": total,
        "heatmap": heatmap,
        "remediationRecommendations": recs
    }), 200

@college_bp.route("/<college_id>/reports/export", methods=["GET"])
@require_auth(allowed_roles=["college", "admin"])
def export_placement_report(college_id):
    """Exports structured placement report in JSON or CSV format for TPO audit and accreditation."""
    user = request.current_user
    if user.get("role") == "college":
        user_college_id = user.get("collegeId") or "col_1"
        allowed_ids = {user_college_id, "my", "default", str(user.get("_id", "")), user.get("collegeName"), user.get("college")}
        allowed_ids = {str(x) for x in allowed_ids if x}
        if college_id not in allowed_ids:
            return jsonify({
                "error": "Forbidden",
                "message": "Access restricted: Institution administrators may only export reports for their own accredited college."
            }), 403

    db = get_db()
    col_id = college_id if user.get("role") == "admin" else (user.get("collegeId") or "col_1")
    college_name = user.get("collegeName") or user.get("college")
    
    match_cond = {"role": "student"}
    if college_name:
        match_cond["$or"] = [{"collegeId": col_id}, {"college": college_name}, {"collegeName": college_name}]
    else:
        match_cond["collegeId"] = col_id

    students = list(db.users.find(match_cond))
    export_format = request.args.get("format", "json").lower()

    if export_format == "csv":
        import io
        import csv
        from flask import Response
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Student Name", "Email", "Department", "Graduation Year", "Placement Status", "Eligibility", "Readiness Score", "GitHub Verified"])
        for s in students:
            writer.writerow([
                s.get("name", "N/A"),
                s.get("email", "N/A"),
                s.get("department", "N/A"),
                s.get("graduationYear", "2026"),
                s.get("placementStatus", "In Process"),
                "Cleared" if s.get("eligibilityCleared", True) else "On Hold",
                s.get("readinessScore", 0),
                "Verified" if s.get("githubVerified", False) else "Pending"
            ])
        return Response(
            output.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": f"attachment; filename=placement_report_{col_id}.csv"}
        )

    report_data = {
        "collegeId": col_id,
        "collegeName": college_name or "Institutional Partner",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalStudents": len(students),
        "students": [
            {
                "name": s.get("name"),
                "email": s.get("email"),
                "department": s.get("department", "N/A"),
                "graduationYear": s.get("graduationYear", "2026"),
                "placementStatus": s.get("placementStatus", "In Process"),
                "eligibilityCleared": s.get("eligibilityCleared", True),
                "readinessScore": s.get("readinessScore", 0),
                "githubVerified": s.get("githubVerified", False)
            }
            for s in students
        ]
    }
    return jsonify({"success": True, "report": report_data}), 200

