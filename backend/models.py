from sqlalchemy import Column, Integer, String, JSON, DateTime, func
from database import Base

# This defines the "Resumes" table in the database
class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    content = Column(JSON, nullable=False)  # This will hold the full resume data
    created_at = Column(DateTime, default=func.now())

# This defines the "Jobs" table in the database
class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    company = Column(String, nullable=False)
    role = Column(String, nullable=False)
    description = Column(String, nullable=True)
    apply_link = Column(String, nullable=True)
    source = Column(String, default="manual")  # "manual" or "linkedin_auto"
    created_at = Column(DateTime, default=func.now())