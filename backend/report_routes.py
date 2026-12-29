from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database.db import get_db
from database.models import Business, FinancialReport

router = APIRouter(
    prefix="/api/businesses/{business_id}/financial-reports",
    tags=["Financial Reports"]
)

class FinancialReportCreate(BaseModel):
    report_data: dict

@router.post("/")
def save_financial_report(
    business_id: int,
    report_input: FinancialReportCreate,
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

    report_data = report_input.report_data

    transaction_count = report_data.get(
        "transaction_count", 0
    )

    new_report = FinancialReport(
        business_id=business_id,
        transaction_count=transaction_count,
        report_data=report_data
    )

    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    return {
        "message": "Financial report saved successfully",
        "report_id": new_report.id,
        "business_id": new_report.business_id,
        "transaction_count": new_report.transaction_count,
        "created_at": new_report.created_at.isoformat()
    }

@router.get("/")
def get_financial_reports(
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

    reports = db.query(FinancialReport).filter(
        FinancialReport.business_id == business_id
    ).order_by(
        FinancialReport.created_at.desc()
    ).all()

    return [
        {
            "id": report.id,
            "business_id": report.business_id,
            "transaction_count": report.transaction_count,
            "report_data": report.report_data,
            "created_at": report.created_at.isoformat()
            if report.created_at else None
        }
        for report in reports
    ]

@router.get("/{report_id}")
def get_financial_report(
    business_id: int,
    report_id: int,
    db: Session = Depends(get_db)
):

    report = db.query(FinancialReport).filter(
        FinancialReport.id == report_id,
        FinancialReport.business_id == business_id
    ).first()

    if not report:
        raise HTTPException(
            status_code=404,
            detail="Financial report not found"
        )

    return {
        "id": report.id,
        "business_id": report.business_id,
        "transaction_count": report.transaction_count,
        "report_data": report.report_data,
        "created_at": report.created_at.isoformat()
        if report.created_at else None
    }