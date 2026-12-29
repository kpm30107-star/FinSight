from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database.db import get_db
from database.models import Business, SchemeAssessment

router = APIRouter(
    prefix="/api/businesses/{business_id}/scheme-assessments",
    tags=["Scheme Assessments"]
)

class SchemeAssessmentCreate(BaseModel):
    scheme_name: str
    question: str
    answer: str
    assessment_data: dict | None = None
    sources: list[dict] = Field(default_factory=list)


@router.post("/")
def save_scheme_assessment(
    business_id: int,
    assessment_input: SchemeAssessmentCreate,
    db: Session = Depends(get_db)
):

    business = db.query(Business).filter(
        Business.id == business_id
    ).first()

    if not business:
        raise HTTPException(
            status_code=404,
            detail="Business not found"
        )

    new_assessment = SchemeAssessment(
        business_id=business_id,
        scheme_name=assessment_input.scheme_name,
        question=assessment_input.question,
        answer=assessment_input.answer,
        assessment_data=assessment_input.assessment_data,
        sources=assessment_input.sources
    )

    db.add(new_assessment)
    db.commit()
    db.refresh(new_assessment)

    return {
        "message": "Scheme assessment saved successfully",
        "assessment_id": new_assessment.id,
        "business_id": new_assessment.business_id,
        "created_at": new_assessment.created_at.isoformat()
    }


@router.get("/")
def get_scheme_assessments(
    business_id: int,
    db: Session = Depends(get_db)
):

    business = db.query(Business).filter(
        Business.id == business_id
    ).first()

    if not business:
        raise HTTPException(
            status_code=404,
            detail="Business not found"
        )

    assessments = db.query(SchemeAssessment).filter(
        SchemeAssessment.business_id == business_id
    ).order_by(
        SchemeAssessment.created_at.desc()
    ).all()

    return [
        {
            "id": assessment.id,
            "business_id": assessment.business_id,
            "scheme_name": assessment.scheme_name,
            "question": assessment.question,
            "answer": assessment.answer,
            "assessment_data": assessment.assessment_data,
            "sources": assessment.sources,
            "created_at": assessment.created_at.isoformat()
            if assessment.created_at else None
        }
        for assessment in assessments
    ]

@router.get("/{assessment_id}")
def get_scheme_assessment(
    business_id: int,
    assessment_id: int,
    db: Session = Depends(get_db)
):

    assessment = db.query(SchemeAssessment).filter(
        SchemeAssessment.id == assessment_id,
        SchemeAssessment.business_id == business_id
    ).first()

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Scheme assessment not found"
        )

    return {
        "id": assessment.id,
        "business_id": assessment.business_id,
        "scheme_name": assessment.scheme_name,
        "question": assessment.question,
        "answer": assessment.answer,
        "assessment_data": assessment.assessment_data,
        "sources": assessment.sources,
        "created_at": assessment.created_at.isoformat()
        if assessment.created_at else None
    }
