"""
Smart Hiring System - Flask Application Factory
"""

import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from backend.config import Config
from backend.database import init_db
from backend.routes.auth_routes import auth_bp
from backend.routes.jobs_routes import jobs_bp
from backend.routes.applications_routes import applications_bp
from backend.routes.resumes_routes import resumes_bp
from backend.routes.college_routes import college_bp
from backend.routes.recruiter_routes import recruiter_bp, recruiter_compat_bp
from backend.routes.admin_routes import admin_bp
from backend.routes.webhook_routes import webhook_bp
from backend.routes.student_routes import student_bp
from backend.routes.notifications_routes import notifications_bp
from backend.routes.github_routes import github_bp
from backend.routes.readiness_routes import readiness_bp
from backend.routes.assessment_routes import assessment_bp
from backend.routes.interview_routes import interview_bp

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Configure CORS for all API endpoints
    cors_origins = (
        [orig.strip() for orig in app.config.get("CORS_ORIGINS", "*").split(",") if orig.strip()]
        if app.config.get("CORS_ORIGINS", "*") != "*"
        else "*"
    )
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-N8N-Webhook-Secret"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    )
    
    # Ensure database indexes and storage directories are initialized
    with app.app_context():
        init_db()
        
    # Register API Blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(jobs_bp)
    app.register_blueprint(applications_bp)
    app.register_blueprint(resumes_bp)
    app.register_blueprint(college_bp)
    app.register_blueprint(recruiter_bp)
    app.register_blueprint(recruiter_compat_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(webhook_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(github_bp)
    app.register_blueprint(readiness_bp)
    app.register_blueprint(assessment_bp)
    app.register_blueprint(interview_bp)
    
    dist_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "dist")
    
    # Root API Info
    @app.route("/api")
    def api_index():
        return jsonify({
            "service": "Smart Hiring System: AI-Based Intelligent Hiring & Placement Platform",
            "version": "1.0.0",
            "status": "OPERATIONAL",
            "endpoints": {
                "auth": "/api/v1/auth",
                "jobs": "/api/v1/jobs",
                "applications": "/api/v1/applications",
                "resumes": "/api/v1/resumes",
                "colleges": "/api/v1/colleges",
                "recruiters": "/api/v1/recruiters",
                "admin": "/api/v1/admin",
                "webhooks": "/api/v1/webhooks",
                "student": "/api/v1/student",
                "notifications": "/api/v1/notifications",
                "github": "/api/v1/github",
                "readiness": "/api/v1/readiness",
                "assessments": "/api/v1/assessments",
                "interviews": "/api/v1/interviews"
            }
        })
        
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        if path.startswith("api"):
            return jsonify({"error": "Not Found", "message": "The requested endpoint does not exist."}), 404
        if path != "" and os.path.exists(os.path.join(dist_dir, path)):
            return send_from_directory(dist_dir, path)
        if os.path.exists(os.path.join(dist_dir, "index.html")):
            return send_from_directory(dist_dir, "index.html")
        return api_index()
        
    # Error Handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Not Found", "message": "The requested endpoint does not exist."}), 404
        
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"error": "Bad Request", "message": str(e)}), 400
        
    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal Server Error", "message": "An unexpected error occurred."}), 500
        
    return app

if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=Config.PORT, debug=Config.DEBUG)
