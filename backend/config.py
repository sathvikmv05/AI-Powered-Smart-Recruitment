import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
base_dir = Path(__file__).resolve().parent
load_dotenv(base_dir / ".env")

class Config:
    PORT = int(os.getenv("PORT", 5000))
    ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = os.getenv("FLASK_DEBUG", "1") == "1"
    
    # Security
    SECRET_KEY = os.getenv("SECRET_KEY", "smarthire_jwt_secret_dev_key_2026_change_in_production")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "smarthire_jwt_secret_dev_key_2026_change_in_production")
    JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", 24))
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")
    
    # MongoDB
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/ai_recruitment")
    DATABASE_NAME = os.getenv("DATABASE_NAME", "ai_recruitment")
    
    # Uploads
    UPLOAD_FOLDER = base_dir / os.getenv("UPLOAD_FOLDER", "uploads/resumes")
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 10 * 1024 * 1024)) # 10MB
    ALLOWED_EXTENSIONS = {"pdf", "txt", "docx"}
    
    # Automation & n8n
    N8N_WEBHOOK_SECRET = os.getenv("N8N_WEBHOOK_SECRET", "n8n_secret_token_smarthire_2026")
    N8N_WEBHOOK_URL = os.getenv("N8N_WEBHOOK_URL", "http://localhost:5678/webhook/recruitment-events")
    
    # AI Engine
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    DEFAULT_SCORING_WEIGHTS = {
        "essential": 0.60,
        "secondary": 0.25,
        "baseline": 0.15
    }
    
    # Platform URLs & Branding
    PLATFORM_NAME = os.getenv("PLATFORM_NAME", "VerifiHire AI")
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
    BACKEND_URL = os.getenv("BACKEND_URL", f"http://localhost:{os.getenv('PORT', 5000)}")

    # Email Service Configuration
    RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
    MAIL_FROM_EMAIL = os.getenv("MAIL_FROM_EMAIL", os.getenv("EMAIL_FROM", "onboarding@resend.dev"))
    EMAIL_FROM_NAME = os.getenv("EMAIL_FROM_NAME", "VerifiHire AI Recruitment Platform")
    EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "auto") # auto | resend | smtp
    
    # Alternative SMTP Configuration
    SMTP_HOST = os.getenv("SMTP_HOST", "")
    SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
    SMTP_USER = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "1") == "1"
    EMAIL_FROM = MAIL_FROM_EMAIL

    # Templates Directory
    TEMPLATES_DIR = base_dir / "templates" / "emails"
