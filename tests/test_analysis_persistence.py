from pathlib import Path
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from backend import main
from database.db import Base, get_db
from database.models import Business, CreditAssessment, FinancialReport

def test_analysis_reuses_selected_business_and_saves_records(monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    test_session = sessionmaker(bind=engine)

    def override_get_db():
        db = test_session()
        try:
            yield db
        finally:
            db.close()

    monkeypatch.setitem(main.app.dependency_overrides, get_db, override_get_db)
    monkeypatch.setattr(
        main,
        "explain_financial_report",
        lambda report: "Local test explanation",
    )

    sample_path = (
        Path(__file__).resolve().parents[1]
        / "sample_data"
        / "sample_transactions.csv"
    )
    sample_csv = sample_path.read_bytes()

    with TestClient(main.app) as client:
        first_response = client.post(
            "/api/analyze",
            data={
                "opening_balance": "0",
                "existing_loan_balance": "100000",
                "existing_monthly_principal": "20000",
                "existing_monthly_interest": "5000",
                "proposed_loan_amount": "300000",
                "proposed_interest_rate": "12",
                "proposed_tenure_months": "24",
                "business_name": "Sample Test Business",
                "business_type": "Manufacturing",
                "business_stage": "Existing",
                "state": "Maharashtra",
            },
            files={"file": ("sample_transactions.csv", sample_csv, "text/csv")},
        )
        assert first_response.status_code == 200
        first_data = first_response.json()
        business_id = first_data["saved_records"]["business_id"]

        second_response = client.post(
            "/api/analyze",
            data={
                "opening_balance": "0",
                "existing_loan_balance": "100000",
                "existing_monthly_principal": "20000",
                "existing_monthly_interest": "5000",
                "proposed_loan_amount": "300000",
                "proposed_interest_rate": "12",
                "proposed_tenure_months": "24",
                "business_id": str(business_id),
                "business_name": "Sample Test Business",
                "business_type": "Manufacturing",
                "business_stage": "Existing",
                "state": "Maharashtra",
            },
            files={"file": ("sample_transactions.csv", sample_csv, "text/csv")},
        )
        assert second_response.status_code == 200
        second_data = second_response.json()

        assert second_data["saved_records"]["business_id"] == business_id
        assert second_data["report"]["monthly_breakdown"] == first_data["report"]["monthly_breakdown"]
        assert len(client.get("/api/businesses/").json()) == 1
        saved_reports = client.get(
            f"/api/businesses/{business_id}/financial-reports/"
        ).json()
        saved_assessments = client.get(
            f"/api/businesses/{business_id}/credit-assessments/"
        ).json()
        assert len(saved_reports) == 2
        assert len(saved_assessments) == 2
        saved_report = next(
            item
            for item in saved_reports
            if item["id"] == first_data["saved_records"]["financial_report_id"]
        )
        saved_assessment = next(
            item
            for item in saved_assessments
            if item["id"] == first_data["saved_records"]["credit_assessment_id"]
        )
        assert saved_report["report_data"] == first_data["report"]
        assert saved_assessment["assessment_data"] == first_data["report"]["creditworthiness"]

    with test_session() as db:
        assert db.query(Business).count() == 1
        assert db.query(FinancialReport).count() == 2
        assert db.query(CreditAssessment).count() == 2

    engine.dispose()
