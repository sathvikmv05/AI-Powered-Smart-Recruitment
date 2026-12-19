"""
Gemini AI Service
Optional Google Gemini 1.5 Flash integration via backend environment variable.
Falls back gracefully to local deterministic NLP engine if unconfigured or error occurs.
"""

import json
from backend.config import Config

_gemini_client = None

def get_gemini_model():
    """Initializes Google Generative AI client if API key is present."""
    global _gemini_client
    if not Config.GEMINI_API_KEY or len(Config.GEMINI_API_KEY.strip()) < 10:
        return None
        
    try:
        import google.generativeai as genai
        genai.configure(api_key=Config.GEMINI_API_KEY.strip())
        model = genai.GenerativeModel("gemini-1.5-flash")
        return model
    except Exception as e:
        print(f"Gemini configuration error: {e}")
        return None

def analyze_resume_with_gemini(resume_text: str) -> dict:
    """Uses Gemini API to extract structured resume attributes if configured."""
    model = get_gemini_model()
    if not model:
        return None
        
    prompt = f"""
    You are an expert AI recruitment parser. Analyze the following resume text and respond with a strict JSON object:
    {{
      "extractedSkills": ["skill1", "skill2"],
      "experienceYears": integer_years,
      "education": "Degree and University",
      "headline": "Professional Headline",
      "resumeScore": integer_between_65_and_98,
      "strengths": ["3 concise strengths"],
      "suggestedImprovements": ["2 actionable recommendations"]
    }}
    
    Resume:
    {resume_text}
    """
    
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Extract json block
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1:
            return json.loads(text[start:end+1])
    except Exception as e:
        print(f"Gemini API request failed, falling back: {e}")
        
    return None

def generate_job_description_with_gemini(prompt: str, role_title: str) -> dict:
    """Uses Gemini to generate complete job specification if configured."""
    model = get_gemini_model()
    if not model:
        return None
        
    system_prompt = f"""
    Generate a complete job description JSON for role "{role_title or 'Software Engineer'}" based on prompt: "{prompt}".
    Return strict JSON:
    {{
      "title": "{role_title}",
      "experienceLevel": "Entry / Early Career (0-2 Yrs)",
      "salary": "$140,000 - $175,000",
      "description": "Comprehensive role description...",
      "essentialSkills": ["4 to 6 required skills"],
      "secondarySkills": ["4 to 6 preferred skills"],
      "requirements": ["4 clear bullets"],
      "perks": ["4 attractive benefits"],
      "screeningThreshold": 75
    }}
    """
    
    try:
        response = model.generate_content(system_prompt)
        text = response.text.strip()
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1:
            return json.loads(text[start:end+1])
    except Exception as e:
        print(f"Gemini job generator fallback: {e}")
        
    return None
