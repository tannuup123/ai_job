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
from upload import router as upload_router

# Load environment variables (.env file)
load_dotenv()

# Create the tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Job Copilot API")

# ─── CORS Middleware ────────────────────────────────────────────
# Using allow_origins=["*"] because our Chrome extension's content script
# runs INSIDE the LinkedIn page, so requests come with Origin: https://www.linkedin.com.
# Since this is a local dev server, allowing all origins is safe.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,  # Must be False when using wildcard origins
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Register Routers ──────────────────────────────────────────
app.include_router(upload_router)

# ─── Gemini Client Setup ───────────────────────────────────────
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
gemini_client = None

if GEMINI_API_KEY and GEMINI_API_KEY != "PASTE_YOUR_GEMINI_API_KEY_HERE":
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)
    print("Gemini client initialized successfully.")
else:
    print("GEMINI_API_KEY not set in .env")

# ─── Pydantic Models ───────────────────────────────────────────
class JobCreate(BaseModel):
    company: str
    role: str
    description: str | None = None

class ResumeCreate(BaseModel):
    title: str
    content: dict

class ExtractedPostPayload(BaseModel):
    """Payload sent by the Chrome extension — structured post data."""
    author: str | None = "Unknown"
    text: str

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
