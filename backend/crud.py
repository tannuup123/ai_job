from sqlalchemy.orm import Session
from models import Resume, Job

# --- Resume Operations ---
def get_resumes(db: Session):
    return db.query(Resume).all()

def create_resume(db: Session, title: str, content: dict):
    db_resume = Resume(title=title, content=content)
    db.add(db_resume)
    db.commit()
    db.refresh(db_resume)
    return db_resume

# --- Job Operations ---
def get_jobs(db: Session):
    return db.query(Job).all()

def create_job(db: Session, company: str, role: str, description: str, apply_link: str = None, source: str = "manual"):
    db_job = Job(company=company, role=role, description=description, apply_link=apply_link, source=source)
    db.add(db_job)
    db.commit()
    db.refresh(db_job)
    return db_job

def job_exists(db: Session, company: str, role: str) -> bool:
    """Check if a job with the same company + role already exists (de-duplication)."""
    return db.query(Job).filter(
        Job.company.ilike(company.strip()),
        Job.role.ilike(role.strip())
    ).first() is not None