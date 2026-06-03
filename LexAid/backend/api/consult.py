import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from models.database import get_db
from models.lawyer import Lawyer
from models.consultation import Consultation
from models.user import User
from api.auth import get_current_user, require_lawyer
from rag.pipeline import run_triage, run_guardian_audit

router = APIRouter()


# --- Pydantic schemas ---

class TriageRequest(BaseModel):
    description: str


class BookRequest(BaseModel):
    lawyer_id: int
    client_id: Optional[int] = None


class MessageRequest(BaseModel):
    sender: str  # "client" | "lawyer"
    content: str


# --- Triage ---

@router.post("/consult/triage")
def triage(body: TriageRequest):
    if not body.description or not body.description.strip():
        raise HTTPException(status_code=400, detail="Please describe your legal problem")

    result = run_triage(body.description.strip())
    return {"success": True, "data": result}


# --- Lawyers ---

@router.get("/consult/lawyers")
def get_lawyers(domain: Optional[str] = Query(None), db: Session = Depends(get_db)):
    query = db.query(Lawyer).filter(Lawyer.is_verified == True)

    if domain:
        query = query.filter(Lawyer.specialization.ilike(f"%{domain}%"))

    lawyers = query.order_by(Lawyer.urgency_queue_score.desc()).all()

    if not lawyers:
        return {"success": True, "data": [], "message": "No specialists currently available for this domain."}

    result = [
        {
            "id": l.id,
            "name": l.name,
            "specialization": l.specialization,
            "experience_years": l.experience_years,
            "bar_council_id": l.bar_council_id,
            "is_verified": l.is_verified,
            "urgency_queue_score": round(l.urgency_queue_score, 3),
            "bio": l.bio,
        }
        for l in lawyers
    ]
    return {"success": True, "data": result}


# --- Booking ---

@router.post("/consult/book")
def book_consultation(body: BookRequest, db: Session = Depends(get_db)):
    lawyer = db.query(Lawyer).filter(Lawyer.id == body.lawyer_id).first()
    if not lawyer:
        raise HTTPException(status_code=404, detail="Lawyer not found")

    # Use provided client_id or a default guest ID (0 = guest)
    client_id = body.client_id if body.client_id else 0

    room_id = str(uuid.uuid4())
    consultation = Consultation(
        client_id=client_id,
        lawyer_id=body.lawyer_id,
        room_id=room_id,
        status="pending",
        transcript="",
        case_brief="",
    )
    db.add(consultation)
    db.commit()
    db.refresh(consultation)

    return {
        "success": True,
        "data": {
            "consultation_id": consultation.id,
            "room_id": room_id,
            "status": consultation.status,
        },
    }


# --- Consultation Room ---

@router.get("/consult/room/{room_id}")
def get_room(room_id: str, db: Session = Depends(get_db)):
    consultation = db.query(Consultation).filter(Consultation.room_id == room_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation room not found")

    lawyer = db.query(Lawyer).filter(Lawyer.id == consultation.lawyer_id).first()

    return {
        "success": True,
        "data": {
            "id": consultation.id,
            "room_id": consultation.room_id,
            "status": consultation.status,
            "transcript": consultation.transcript or "",
            "case_brief": consultation.case_brief or "",
            "lawyer_specialization": lawyer.specialization if lawyer else "Unknown",
            "created_at": consultation.created_at.isoformat() if consultation.created_at else None,
        },
    }


@router.post("/consult/room/{room_id}/message")
def add_message(room_id: str, body: MessageRequest, db: Session = Depends(get_db)):
    consultation = db.query(Consultation).filter(Consultation.room_id == room_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation room not found")

    if consultation.status == "completed":
        raise HTTPException(status_code=400, detail="Consultation has ended")

    # Activate if pending
    if consultation.status == "pending":
        consultation.status = "active"

    # Append to transcript
    existing = consultation.transcript or ""
    new_line = f"[{body.sender.upper()}]: {body.content}"
    consultation.transcript = (existing + "\n" + new_line).strip()

    db.commit()
    db.refresh(consultation)

    return {
        "success": True,
        "data": {
            "room_id": room_id,
            "status": consultation.status,
            "transcript": consultation.transcript,
        },
    }


@router.post("/consult/room/{room_id}/audit")
def run_audit(room_id: str, db: Session = Depends(get_db)):
    consultation = db.query(Consultation).filter(Consultation.room_id == room_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation room not found")

    audit_result = run_guardian_audit(consultation.transcript or "")

    # Save generated case brief
    if audit_result.get("case_brief"):
        consultation.case_brief = audit_result["case_brief"]
        db.commit()

    return {"success": True, "data": audit_result}


@router.post("/consult/room/{room_id}/end")
def end_consultation(room_id: str, db: Session = Depends(get_db)):
    consultation = db.query(Consultation).filter(Consultation.room_id == room_id).first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation room not found")

    consultation.status = "completed"
    db.commit()

    return {"success": True, "data": {"room_id": room_id, "status": "completed"}}


# --- Dashboard ---

@router.get("/dashboard/queue")
def get_dashboard_queue(
    current_user: User = Depends(require_lawyer),
    db: Session = Depends(get_db),
):
    # Find lawyer profile linked to this user by email (simplified lookup)
    # In a real system this would be a proper FK relationship
    consultations = (
        db.query(Consultation)
        .filter(Consultation.status.in_(["pending", "active"]))
        .order_by(Consultation.id.desc())
        .all()
    )

    result = []
    for c in consultations:
        lawyer = db.query(Lawyer).filter(Lawyer.id == c.lawyer_id).first()
        result.append({
            "consultation_id": c.id,
            "room_id": c.room_id,
            "client_id": c.client_id,
            "lawyer_name": lawyer.name if lawyer else "Unknown",
            "domain": lawyer.specialization if lawyer else "Unknown",
            "status": c.status,
            "match_score": round(lawyer.urgency_queue_score, 3) if lawyer else 0.5,
            "case_brief": c.case_brief or "",
            "created_at": c.created_at.isoformat() if c.created_at else None,
        })

    return {"success": True, "data": result}


@router.get("/dashboard/all")
def get_all_consultations(
    current_user: User = Depends(require_lawyer),
    db: Session = Depends(get_db),
):
    consultations = db.query(Consultation).order_by(Consultation.id.desc()).all()

    result = []
    for c in consultations:
        lawyer = db.query(Lawyer).filter(Lawyer.id == c.lawyer_id).first()
        result.append({
            "consultation_id": c.id,
            "room_id": c.room_id,
            "client_id": c.client_id,
            "domain": lawyer.specialization if lawyer else "Unknown",
            "status": c.status,
            "match_score": round(lawyer.urgency_queue_score, 3) if lawyer else 0.5,
            "case_brief": c.case_brief or "",
            "created_at": c.created_at.isoformat() if c.created_at else None,
        })

    return {"success": True, "data": result}
