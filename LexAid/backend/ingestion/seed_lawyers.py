"""
seed_lawyers.py
Seeds 10 diverse verified lawyer profiles into the SQLite database.
2 each for: Criminal Law, Property Law, Family Law, Consumer Law, RTI
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


LAWYERS = [
    # ── Criminal Law ──────────────────────────────────────────────────────────
    {
        "name": "Adv. Rajiv Krishnamurthy",
        "specialization": "Criminal Law",
        "experience_years": 22,
        "bar_council_id": "MH/12345/2002",
        "is_verified": True,
        "urgency_queue_score": 0.96,
        "bio": (
            "Senior criminal advocate with 22 years of experience before the Bombay High Court "
            "and Supreme Court of India. Specialises in NDPS cases, white-collar crime, and "
            "bail applications. Has successfully defended clients in over 400 criminal trials "
            "including high-profile IPC Section 302 and 376 matters."
        ),
    },
    {
        "name": "Adv. Priya Nambiar",
        "specialization": "Criminal Law",
        "experience_years": 14,
        "bar_council_id": "KL/67890/2010",
        "is_verified": True,
        "urgency_queue_score": 0.88,
        "bio": (
            "Criminal defence lawyer based in Kerala with a strong track record in domestic "
            "violence cases, dowry harassment (IPC 498A/304B), and women's rights. "
            "Provides legal aid to underprivileged women and has worked extensively with "
            "Kerala Legal Services Authority. Fluent in Malayalam, Tamil, and English."
        ),
    },

    # ── Property Law ─────────────────────────────────────────────────────────
    {
        "name": "Adv. Suresh Agarwal",
        "specialization": "Property Law",
        "experience_years": 18,
        "bar_council_id": "DL/23456/2006",
        "is_verified": True,
        "urgency_queue_score": 0.91,
        "bio": (
            "Property and real estate lawyer with 18 years of practice in Delhi. Expert in "
            "title disputes, sale deed registration, adverse possession, mortgage enforcement, "
            "and housing society matters. Has represented clients before Revenue Courts, "
            "Civil Courts, and the National Company Law Tribunal on property disputes."
        ),
    },
    {
        "name": "Adv. Lakshmi Venkataraman",
        "specialization": "Property Law",
        "experience_years": 11,
        "bar_council_id": "TN/78901/2013",
        "is_verified": True,
        "urgency_queue_score": 0.79,
        "bio": (
            "Chennai-based property lawyer specialising in agricultural land disputes, "
            "patta/chitta regularisation, and urban land ceiling matters in Tamil Nadu. "
            "Experienced in RERA (Real Estate Regulatory Authority) complaints and builder "
            "disputes. Handles NRI property inheritance and transfer cases."
        ),
    },

    # ── Family Law ───────────────────────────────────────────────────────────
    {
        "name": "Adv. Meenakshi Sharma",
        "specialization": "Family Law",
        "experience_years": 16,
        "bar_council_id": "RJ/34567/2008",
        "is_verified": True,
        "urgency_queue_score": 0.93,
        "bio": (
            "Family law practitioner in Rajasthan with deep expertise in Hindu Marriage Act, "
            "divorce proceedings, alimony, and child custody matters. Certified mediator who "
            "helps families resolve disputes amicably. Has handled over 600 family court cases "
            "and frequently appears before the Rajasthan High Court family bench."
        ),
    },
    {
        "name": "Adv. Arjun Malhotra",
        "specialization": "Family Law",
        "experience_years": 8,
        "bar_council_id": "PB/45678/2016",
        "is_verified": True,
        "urgency_queue_score": 0.72,
        "bio": (
            "Young and dynamic family law advocate in Punjab. Specialises in mutual consent "
            "divorce, maintenance proceedings under CrPC Section 125, and inter-faith marriage "
            "issues under the Special Marriage Act, 1954. Provides sensitive counselling to "
            "clients navigating difficult family situations."
        ),
    },

    # ── Consumer Law ─────────────────────────────────────────────────────────
    {
        "name": "Adv. Sunita Pillai",
        "specialization": "Consumer Law",
        "experience_years": 13,
        "bar_council_id": "MH/56789/2011",
        "is_verified": True,
        "urgency_queue_score": 0.85,
        "bio": (
            "Consumer protection lawyer based in Pune with extensive experience filing "
            "complaints before District Consumer Disputes Redressal Commissions and the "
            "State Commission. Specialises in insurance claim rejections, medical negligence, "
            "e-commerce fraud, and telecom service complaints. Has won compensation in "
            "landmark cases against major national insurers."
        ),
    },
    {
        "name": "Adv. Deepak Choudhary",
        "specialization": "Consumer Law",
        "experience_years": 9,
        "bar_council_id": "WB/90123/2015",
        "is_verified": True,
        "urgency_queue_score": 0.67,
        "bio": (
            "Kolkata-based consumer advocate representing clients in banking fraud, "
            "defective product liability, and builder/developer disputes. Regular panellist "
            "at consumer awareness programmes and has published articles on consumer rights "
            "in India. Proficient in using the e-Daakhil portal for online filings."
        ),
    },

    # ── RTI ──────────────────────────────────────────────────────────────────
    {
        "name": "Adv. Nalini Iyer",
        "specialization": "RTI",
        "experience_years": 20,
        "bar_council_id": "KA/01234/2004",
        "is_verified": True,
        "urgency_queue_score": 0.98,
        "bio": (
            "RTI activist and lawyer with 20 years of experience in Bangalore. Has filed "
            "over 1,500 RTI applications and appeared in hundreds of second appeals before "
            "the Karnataka State Information Commission. Specialises in exposing corruption "
            "in public works, education, and healthcare sectors using RTI. Conducts free RTI "
            "workshops for rural communities."
        ),
    },
    {
        "name": "Adv. Vikram Rao",
        "specialization": "RTI",
        "experience_years": 6,
        "bar_council_id": "AP/12340/2018",
        "is_verified": True,
        "urgency_queue_score": 0.64,
        "bio": (
            "RTI practitioner from Hyderabad focusing on government scheme transparency, "
            "ration card and MGNREGA related RTI applications, and Central Information "
            "Commission appeals. Assists citizens with second appeals and writ petitions "
            "when information is wrongfully denied. Also handles RTI matters related to "
            "urban local body services."
        ),
    },
]


def seed_lawyers():
    """Insert lawyer records into SQLite via SQLAlchemy."""
    from models.database import SessionLocal, engine, Base
    from models.lawyer import Lawyer

    # Create tables if not exists
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Clear existing lawyers to avoid duplicates on re-seed
        db.query(Lawyer).delete()
        db.commit()

        for data in LAWYERS:
            lawyer = Lawyer(**data)
            db.add(lawyer)

        db.commit()
        print(f"   ✅ Inserted {len(LAWYERS)} verified lawyer profiles.")
        print("   Specializations: Criminal (2), Property (2), Family (2), Consumer (2), RTI (2)")
    finally:
        db.close()


if __name__ == "__main__":
    seed_lawyers()
