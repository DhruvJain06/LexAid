"""
seed_demo.py
Master seeding script for LexAid.
Initialises the SQLite database, seeds the ChromaDB knowledge base, and seeds lawyer profiles.
Run from the backend/ directory:
    python ingestion/seed_demo.py
"""

import os
import sys

# Ensure backend root is on path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()


def init_database():
    """Create all SQLite tables via SQLAlchemy."""
    print("🗄️  Initialising SQLite database...")
    from models.database import engine, Base
    # Import models so they register with Base metadata
    import models.user  # noqa
    import models.lawyer  # noqa
    import models.consultation  # noqa
    import models.session  # noqa
    Base.metadata.create_all(bind=engine)
    print("   ✅ Database tables created.")


def main():
    print("=" * 60)
    print("  LexAid — Demo Environment Setup")
    print("=" * 60)

    # Step 1: Init database
    init_database()

    # Step 2: Seed knowledge base (ChromaDB)
    print("\n📚 Step 2: Seeding legal knowledge base...")
    from ingestion.seed_knowledge import seed_knowledge
    seed_knowledge()

    # Step 3: Seed lawyer profiles (SQLite)
    print("\n👩‍⚖️  Step 3: Seeding lawyer profiles...")
    from ingestion.seed_lawyers import seed_lawyers
    seed_lawyers()

    print("\n" + "=" * 60)
    print("  ✅ LexAid demo environment ready!")
    print("=" * 60)
    print("\nNext steps:")
    print("  1. Ensure CEREBRAS_API_KEY is set in backend/.env")
    print("  2. Run: uvicorn main:app --reload")
    print("  3. In new terminal: cd frontend && npm install && npm run dev")
    print("  4. Open: http://localhost:3000")
    print()


if __name__ == "__main__":
    main()
