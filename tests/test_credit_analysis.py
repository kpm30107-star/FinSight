from pathlib import Path
import pandas as pd
import pytest
from ai_core.financial_analysis import analyze_transactions
from ai_core.credit_analysis import (
    calculate_emi,
    calculate_creditworthiness
)

def test_emi_with_zero_interest():
    result = calculate_emi(
        principal=12000,
        annual_interest_rate=0,
        tenure_months=12
    )

    assert result == 1000

def test_emi_with_interest():
    result = calculate_emi(
        principal=100000,
        annual_interest_rate=12,
        tenure_months=12
    )

    assert result == pytest.approx(8884.87, abs=0.01)

def test_emi_with_zero_tenure():
    with pytest.raises(ValueError):
        calculate_emi(
            principal=100000,
            annual_interest_rate=12,
            tenure_months=0
        )

def test_creditworthiness_calculation():
    financial_report = {
        "profitability": {
            "sales_revenue": 100000,
            "other_income": 0,
            "cost_of_goods_sold": 20000,
            "operating_expenses": 30000,
            "tax_expense": 0
        },
        "monthly_breakdown": [
            {"month": "October"},
            {"month": "November"}
        ]
    }

    result = calculate_creditworthiness(
        financial_report=financial_report,
        existing_loan_balance=50000,
        existing_monthly_principal=3000,
        existing_monthly_interest=1000,
        proposed_loan_amount=100000,
        proposed_interest_rate=12,
        proposed_tenure_months=12
    )

    assert result["cash_available_for_debt_service"] == 50000

    assert result["average_monthly_cfads"] == 25000

    assert result["existing_debt"]["monthly_debt_service"] == 4000

    assert result["existing_debt"]["dscr"] == 6.25

    assert result["proposed_loan"]["estimated_monthly_emi"] == pytest.approx(
        8884.87, abs=0.01
    )

def test_negative_proposed_loan_amount():
    financial_report = {
        "profitability": {
            "sales_revenue": 100000,
            "other_income": 0,
            "cost_of_goods_sold": 20000,
            "operating_expenses": 30000,
            "tax_expense": 0
        },
        "monthly_breakdown": []
    }

    with pytest.raises(ValueError):
        calculate_creditworthiness(
            financial_report=financial_report,
            existing_loan_balance=0,
            existing_monthly_principal=0,
            existing_monthly_interest=0,
            proposed_loan_amount=-100000,
            proposed_interest_rate=12,
            proposed_tenure_months=12
        )


def test_sample_csv_credit_assessment_uses_report_and_loan_inputs():
    sample_path = (
        Path(__file__).resolve().parents[1]
        / "sample_data"
        / "sample_transactions.csv"
    )
    report = analyze_transactions(pd.read_csv(sample_path))

    result = calculate_creditworthiness(
        financial_report=report,
        existing_loan_balance=100000,
        existing_monthly_principal=20000,
        existing_monthly_interest=5000,
        proposed_loan_amount=300000,
        proposed_interest_rate=12,
        proposed_tenure_months=24,
    )

    assert result["months_covered"] == 3
    assert result["cash_available_for_debt_service"] == 647500
    assert result["average_monthly_cfads"] == pytest.approx(215833.33, abs=0.01)
    assert result["existing_debt"]["monthly_debt_service"] == 25000
    assert result["existing_debt"]["dscr"] == 8.63
    assert result["proposed_loan"]["estimated_monthly_emi"] == pytest.approx(
        14122.04,
        abs=0.01,
    )
    assert result["repayment_capacity"]["projected_total_monthly_debt_service"] == pytest.approx(
        39122.04,
        abs=0.01,
    )
    assert result["repayment_capacity"]["projected_dscr"] == 5.52
    assert result["repayment_capacity"]["estimated_additional_monthly_headroom"] == pytest.approx(
        147666.67,
        abs=0.01,
    )
    assert result["repayment_capacity"]["maximum_monthly_debt_service"] == pytest.approx(
        172666.67,
        abs=0.01,
    )
    assert result["repayment_capacity"]["proposed_emi_within_headroom"] is True