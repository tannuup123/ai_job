AI Job Copilot

An AI-powered tool to help find jobs on LinkedIn and automatically tailor resumes using OpenAI/Gemini.
Built using a clean architecture monorepo.

Project Structure

/backend: FastAPI backend (Python) connected to a managed PostgreSQL database (Supabase).

/frontend: React dashboard for editing resumes (No complex auth, static API key security).

/extension: Chrome Extension to scrape LinkedIn jobs.

Features

AI Resume Optimization: Tailors your resume based on specific job descriptions.

Job Scraper: Chrome extension to extract job posts directly from your LinkedIn feed.

Simple Security: Secured via a static Backend API key.