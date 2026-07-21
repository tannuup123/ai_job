import os
import json
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, SessionLocal, Base
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
import crud, models

# Load environment variables (.env file)
load_dotenv()

# Create the tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Job Copilot API")

# ─── CORS Middleware ────────────────────────────────────────────
# Allows the React frontend and Chrome extension to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "chrome-extension://*",   # Allow any Chrome extension
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Gemini Client Setup ───────────────────────────────────────
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
gemini_client = None

if GEMINI_API_KEY and GEMINI_API_KEY != "PASTE_YOUR_GEMINI_API_KEY_HERE":
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)
    print("✅ Gemini client initialized successfully.")
else:
    print("⚠️  GEMINI_API_KEY not set in .env — /jobs/extract endpoint will not work.")

# ─── Pydantic Models ───────────────────────────────────────────
class JobCreate(BaseModel):
    company: str
    role: str
    description: str | None = None

class ResumeCreate(BaseModel):
    title: str
    content: dict

class RawTextPayload(BaseModel):
    """Payload sent by the Chrome extension — just raw scraped text."""
    raw_text: str

# ─── Database Dependency ───────────────────────────────────────
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ─── Routes ────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"message": "AI Job Copilot API is running!"}

# --- Resume Endpoints ---
@app.get("/resumes")
def read_resumes(db: Session = Depends(get_db)):
    return crud.get_resumes(db)

@app.post("/resumes")
def add_resume(resume: ResumeCreate, db: Session = Depends(get_db)):
    return crud.create_resume(db, resume.title, resume.content)

# --- Job Endpoints ---
@app.get("/jobs")
def read_jobs(db: Session = Depends(get_db)):
    return crud.get_jobs(db)

@app.post("/jobs")
def add_job(job: JobCreate, db: Session = Depends(get_db)):
    return crud.create_job(db, job.company, job.role, job.description, source="manual")

# ─── NEW: AI-Powered Job Extraction Endpoint ──────────────────
# This is called by the Chrome extension with raw LinkedIn text.
# Gemini 2.5 Flash parses it into structured job data.
@app.post("/jobs/extract")
def extract_and_save_job(payload: RawTextPayload, db: Session = Depends(get_db)):
    """
    Receives raw text from the Chrome extension, uses Gemini 2.5 Flash
    to extract structured job information, and saves it to the database.
    """
    # 1. Check if Gemini is configured
    if not gemini_client:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key not configured. Please set GEMINI_API_KEY in your .env file."
        )

    # 2. Build the prompt for Gemini
    prompt = f"""You are a job posting parser. Extract the following fields from this LinkedIn post or job listing text.

Return ONLY a valid JSON object with these exact keys:
- "company": The company name (string)
- "role": The job title / role (string)
- "description": A brief 1-2 sentence summary of the role (string)

If you cannot determine a field, use "Unknown" for that field.
Do NOT include any markdown formatting, code fences, or extra text. Return ONLY the raw JSON object.

--- START OF TEXT ---
{payload.raw_text[:3000]}
--- END OF TEXT ---"""

    # 3. Call Gemini 2.5 Flash
    try:
        response = gemini_client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        raw_response = response.text.strip()

        # Clean up response — remove markdown code fences if Gemini adds them
        if raw_response.startswith("```"):
            raw_response = raw_response.split("\n", 1)[1]  # Remove first line (```json)
            raw_response = raw_response.rsplit("```", 1)[0]  # Remove trailing ```
            raw_response = raw_response.strip()

        parsed = json.loads(raw_response)

    except json.JSONDecodeError:
        raise HTTPException(status_code=422, detail=f"Gemini returned invalid JSON: {raw_response[:200]}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini API error: {str(e)}")

    # 4. Extract the fields
    company = parsed.get("company", "Unknown").strip()
    role = parsed.get("role", "Unknown").strip()
    description = parsed.get("description", "").strip()

    # 5. De-duplication — don't save if this exact job already exists
    if crud.job_exists(db, company, role):
        return {"status": "skipped", "reason": "duplicate", "company": company, "role": role}

    # 6. Save to database with source = "linkedin_auto"
    new_job = crud.create_job(db, company, role, description, source="linkedin_auto")

    return {
        "status": "saved",
        "job": {
            "id": new_job.id,
            "company": new_job.company,
            "role": new_job.role,
            "description": new_job.description,
            "source": new_job.source,
        }
    }