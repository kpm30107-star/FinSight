from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database.db import get_db
from database.models import Business

router = APIRouter(
    prefix="/api/businesses",
    tags=["Businesses"]
)

class BusinessCreate(BaseModel):
    business_name: str = Field(min_length=1, max_length=150)
    business_type: str
    business_stage: str
    state: str

    annual_turnover: float = Field(default=0, ge=0)
    project_cost: float = Field(default=0, ge=0)

    udyam_registered: str = "Unknown"

class BusinessUpdate(BaseModel):
    business_name: str | None = Field(default=None, min_length=1, max_length=150)
    business_type: str | None = None
    business_stage: str | None = None
    state: str | None = None

    annual_turnover: float | None = Field(default=None, ge=0)
    project_cost: float | None = Field(default=None, ge=0)

    udyam_registered: str | None = None

def business_to_dict(business):
    return {
        "id": business.id,
        "business_name": business.business_name,
        "business_type": business.business_type,
        "business_stage": business.business_stage,
        "state": business.state,
        "annual_turnover": business.annual_turnover,
        "project_cost": business.project_cost,
        "udyam_registered": business.udyam_registered,
        "created_at": business.created_at.isoformat()
        if business.created_at else None
    }

@router.post("/")
def create_business(
    business_data: BusinessCreate,
    db: Session = Depends(get_db)
):
    new_business = Business(
        **business_data.model_dump()
    )

    db.add(new_business)
    db.commit()
    db.refresh(new_business)

    return {
        "message": "Business registered successfully",
        "business": business_to_dict(new_business)
    }

@router.get("/")
def get_businesses(db: Session = Depends(get_db)):
    businesses = db.query(Business).order_by(
        Business.created_at.desc()
    ).all()

    return [
        business_to_dict(business)
        for business in businesses
    ]

@router.get("/{business_id}")
def get_business(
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

    return business_to_dict(business)

@router.put("/{business_id}")
def update_business(
    business_id: int,
    business_data: BusinessUpdate,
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

    updated_fields = business_data.model_dump(
        exclude_unset=True
    )

    for field, value in updated_fields.items():
        setattr(business, field, value)

    db.commit()
    db.refresh(business)

    return {
        "message": "Business updated successfully",
        "business": business_to_dict(business)
    }