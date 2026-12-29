from typing import Optional
from database.models import (
    Business,
    FinancialReport,
    CreditAssessment
)

def save_analysis_records(
    db,
    business_profile,
    financial_report,
    credit_report,
    business_id: Optional[int] = None
):
    """
    Save financial and credit assessments.

    If business_id is provided, reuse that business.
    Otherwise, create a new business.
    """

    try:
        if business_id is not None:
            business = (
                db.query(Business)
                .filter(Business.id == business_id)
                .first()
            )

            if business is None:
                raise ValueError("Business not found.")

        else:
            business = Business(
                business_name=business_profile.get(
                    "business_name", "Unnamed Business"
                ),
                business_type=business_profile.get("business_type"),
                business_stage=business_profile.get("business_stage"),
                state=business_profile.get("state"),
                annual_turnover=business_profile.get("annual_turnover", 0),
                project_cost=business_profile.get("project_cost", 0),
                udyam_registered=str(
                    business_profile.get("udyam_registered", "Unknown")
                )
            )

            db.add(business)
            db.flush()

        financial_record = FinancialReport(
            business_id=business.id,
            transaction_count=financial_report.get("transaction_count", 0),
            report_data=financial_report
        )

        db.add(financial_record)

        credit_record = CreditAssessment(
            business_id=business.id,
            assessment_data=credit_report
        )

        db.add(credit_record)

        db.commit()

        db.refresh(financial_record)
        db.refresh(credit_record)

        return {
            "business_id": business.id,
            "financial_report_id": financial_record.id,
            "credit_assessment_id": credit_record.id,
            "message": "Analysis records saved successfully."
        }

    except Exception:
        db.rollback()
        raise
