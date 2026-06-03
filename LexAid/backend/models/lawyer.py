from sqlalchemy import Column, Integer, String, Boolean, Float, Text
from models.database import Base


class Lawyer(Base):
    __tablename__ = "lawyers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)  # Criminal Law, Property Law, Family Law, Consumer Law, RTI
    experience_years = Column(Integer, nullable=False)
    bar_council_id = Column(String, unique=True, nullable=False)
    is_verified = Column(Boolean, default=True, nullable=False)
    urgency_queue_score = Column(Float, default=0.5, nullable=False)
    bio = Column(Text, nullable=True)
