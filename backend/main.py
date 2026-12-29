from io import BytesIO
import pandas as pd
from pydantic import BaseModel
from typing import Optional
from backend.business_routes import router as business_router
from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile
)
from fastapi.middleware.cors import CORSMiddleware
from ai_core.financial_analysis import analyze_transactions
from ai_core.credit_analysis import calculate_creditworthiness
from ai_core.scheme_rag import answer_scheme_question
from ai_core.ollama_client import (
    explain_financial_report,
    OllamaUnavailableError
)
from backend.credit_routes import router as credit_router
from backend.report_routes import router as report_router
from backend.scheme_routes import router as scheme_router

from fastapi import Depends
from sqlalchemy.orm import Session

from database.db import get_db
from backend.save_helpers import save_analysis_records
from database.models import Business, SchemeAssessment


app = FastAPI(
    title="FinSight",
    description="Financial analysis, creditworthiness and MSME scheme assistant",
    version="1.0.0"
)
app.include_router(business_router)
app.include_router(report_router)
app.include_router(credit_router)
app.include_router(scheme_router)



app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://[::1]:5173",
        "https://finsight-frontend-phi.vercel.app"
        "https://finsight-frontend-8fvcp3d08-kpm30107-9163s-projects.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


MAX_FILE_SIZE = 5 * 1024 * 1024



class SchemeQuestionRequest(BaseModel):
    question: str
    business_profile: Optional[dict] = None
    business_id: Optional[int] = None



@app.get("/api/health")
def health_check():

    return {
        "status": "ok",
        "message": "FinSight API is running"
    }



@app.post("/api/scheme-question")
def scheme_question(
    payload: SchemeQuestionRequest,
    db: Session = Depends(get_db)
):
    try:
        question = payload.question.strip()

        if not question:
            raise HTTPException(
                status_code=400,
                detail="Please enter a scheme question."
            )

        profile = payload.business_profile or {}

        result = answer_scheme_question(
            question,
            profile
        )

        business = None

        if payload.business_id is not None:
            business = db.query(Business).filter(
                Business.id == payload.business_id
            ).first()

            if business is None:
                raise HTTPException(
                    status_code=404,
                    detail="Business not found."
                )

        else:
            business = Business(
                business_name=profile.get(
                    "business_name",
                    "Unnamed Business"
                ),
                business_type=profile.get("business_type"),
                business_stage=profile.get("business_stage"),
                state=profile.get("state"),
                annual_turnover=float(
                    profile.get("annual_turnover") or 0
                ),
                project_cost=float(
                    profile.get("project_cost") or 0
                ),
                udyam_registered=str(
                    profile.get("udyam_registered", "Unknown")
                )
            )

            db.add(business)
            db.flush()

        scheme_record = SchemeAssessment(
            business_id=business.id,
            scheme_name=(
                "PMEGP"
                if "pmegp" in payload.question.lower()
                else "MSME Scheme Query"
            ),
            question=payload.question,
            answer=result.get("answer", ""),
            assessment_data=result.get("eligibility_assessment"),
            sources=result.get("sources", [])
        )

        db.add(scheme_record)
        db.commit()
        db.refresh(scheme_record)

        result["saved_records"] = {
            "business_id": business.id,
            "scheme_assessment_id": scheme_record.id,
            "message": "Scheme assessment saved successfully."
        }

        return result

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Could not save scheme assessment: {str(error)}"
        )




@app.post("/api/analyze")
def analyze_csv(
    file: UploadFile = File(...),
    opening_balance: float = Form(...),
    business_id: Optional[int] = Form(None),
    business_name: str = Form("Unnamed Business"),
    business_type: str = Form("Unknown"),
    business_stage: str = Form("Unknown"),
    state: str = Form("Unknown"),
    annual_turnover: float = Form(0),
    project_cost: float = Form(0),
    udyam_registered: str = Form("Unknown"),

    existing_loan_balance: float = Form(0),
    existing_monthly_principal: float = Form(0),
    existing_monthly_interest: float = Form(0),

    proposed_loan_amount: float = Form(0),
    proposed_interest_rate: float = Form(0),
    proposed_tenure_months: int = Form(12),

    db: Session = Depends(get_db)
):

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    if opening_balance < 0:
        raise HTTPException(
            status_code=400,
            detail="Opening balance cannot be negative."
        )

    if annual_turnover < 0 or project_cost < 0:
        raise HTTPException(
            status_code=400,
            detail="Turnover and project cost cannot be negative."
        )

    contents = file.file.read(MAX_FILE_SIZE + 1)
    file.file.close()

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File is too large. Maximum size is 5 MB."
        )

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    try:
        transactions = pd.read_csv(BytesIO(contents))

    except (
        pd.errors.EmptyDataError,
        pd.errors.ParserError,
        UnicodeDecodeError
    ):
        raise HTTPException(
            status_code=400,
            detail="Could not read the CSV. Check its format."
        )

    try:

        report = analyze_transactions(
            transactions,
            opening_balance
        )

        credit_report = calculate_creditworthiness(
            financial_report=report,
            existing_loan_balance=existing_loan_balance,
            existing_monthly_principal=existing_monthly_principal,
            existing_monthly_interest=existing_monthly_interest,
            proposed_loan_amount=proposed_loan_amount,
            proposed_interest_rate=proposed_interest_rate,
            proposed_tenure_months=proposed_tenure_months
        )

        report["creditworthiness"] = credit_report

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    business_profile = {
        "business_name": business_name,
        "business_type": business_type,
        "business_stage": business_stage,
        "state": state,
        "annual_turnover": annual_turnover,
        "project_cost": project_cost,
        "udyam_registered": udyam_registered
    }

    try:

        saved_records = save_analysis_records(
            db=db,
            business_profile=business_profile,
            financial_report=report,
            credit_report=credit_report,
            business_id=business_id
        )

    except ValueError as error:

        raise HTTPException(
            status_code=404,
            detail=str(error)
        )

    except Exception as error:

        print("DATABASE SAVE ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Analysis completed, but saving records to the database failed."
        )

    try:

        explanation = explain_financial_report(report)
        ai_status = "ready"

    except OllamaUnavailableError as error:

        print("\nGEMINI ERROR:")
        print(error)

        explanation = (
            "AI explanation is unavailable. "
            "Check the backend terminal for the error."
        )

        ai_status = "unavailable"

    return {
        "filename": file.filename,
        "report": report,
        "ai_explanation": explanation,
        "ai_status": ai_status,
        "saved_records": saved_records
    }
