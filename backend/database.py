import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

# 1. Open the secret .env file
load_dotenv()

# 2. Get the database URL string you pasted in there
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL")

# 3. Create the "engine". Think of this as the actual cable connecting Python to Supabase.
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# 4. Create a "session maker". This creates temporary chat windows with the database when we need to save something.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 5. This is a base class that we will use later to create our database tables (Resumes and Jobs).
Base = declarative_base()
