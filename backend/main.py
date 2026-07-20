from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from database import engine, SessionLocal, Base
import crud, models

# Create the tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Job Copilot API")

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
async def root():
    return {"message": "AI Job Copilot API is running!"}

# --- Resume Endpoints ---
@app.get("/resumes")
def read_resumes(db: Session = Depends(get_db)):
    return crud.get_resumes(db)

@app.post("/resumes")
def add_resume(title: str, content: dict, db: Session = Depends(get_db)):
    return crud.create_resume(db, title, content)

# --- Job Endpoints ---
@app.get("/jobs")
def read_jobs(db: Session = Depends(get_db)):
    return crud.get_jobs(db)

@app.post("/jobs")
def add_job(company: str, role: str, description: str = None, db: Session = Depends(get_db)):
    return crud.create_job(db, company, role, description)