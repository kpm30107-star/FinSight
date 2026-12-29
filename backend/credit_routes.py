from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database.db import get_db
from database.models import Business, CreditAssessment

router = APIRouter(
    prefix="/api/businesses/{business_id}/credit-assessments",
    tags=["Credit Assessments"]
)

class CreditAssessmentCreate(BaseModel):
    assessment_data: dict


@router.post("/")
def save_credit_assessment(
    business_id: int,
    assessment_input: CreditAssessmentCreate,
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

    new_assessment = CreditAssessment(
        business_id=business_id,
        assessment_data=assessment_input.assessment_data
    )

    db.add(new_assessment)
    db.commit()
    db.refresh(new_assessment)

    return {
        "message": "Credit assessment saved successfully",
        "assessment_id": new_assessment.id,
        "business_id": new_assessment.business_id,
        "created_at": new_assessment.created_at.isoformat()
    }

@router.get("/")
def get_credit_assessments(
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

    assessments = db.query(CreditAssessment).filter(
        CreditAssessment.business_id == business_id
    ).order_by(
        CreditAssessment.created_at.desc()
    ).all()

    return [
        {
            "id": assessment.id,
            "business_id": assessment.business_id,
            "assessment_data": assessment.assessment_data,
            "created_at": assessment.created_at.isoformat()
            if assessment.created_at else None
        }
        for assessment in assessments
    ]


@router.get("/{assessment_id}")
def get_credit_assessment(
    business_id: int,
    assessment_id: int,
    db: Session = Depends(get_db)
):

    assessment = db.query(CreditAssessment).filter(
        CreditAssessment.id == assessment_id,
        CreditAssessment.business_id == business_id
    ).first()

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Credit assessment not found"
        )

    return {
        "id": assessment.id,
        "business_id": assessment.business_id,
        "assessment_data": assessment.assessment_data,
        "created_at": assessment.created_at.isoformat()
        if assessment.created_at else None
    }
