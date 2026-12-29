from pathlib import Path
import pandas as pd
import pytest
from ai_core.financial_analysis import analyze_transactions

def test_financial_calculations():

    data = pd.DataFrame({
        "date": [
            "2026-12-01",
            "2026-12-02"
        ],

        "description": [
            "Customer payment",
            "Raw material purchase"
        ],

        "credit": [
            100000,
            0
        ],

        "debit": [
            0,
            30000
        ]
    })

    report = analyze_transactions(data)

    assert report["total_inflows"] == 100000

    assert report["total_outflows"] == 30000

    assert report["net_cash_flow"] == 70000

    assert report["cash_flow_status"] == "Positive"

    assert report["transaction_count"] == 2


def test_missing_column():

    data = pd.DataFrame({
        "date": ["2026-12-01"],
        "credit": [10000],
        "debit": [2000]
    })

    with pytest.raises(ValueError):

        analyze_transactions(data)


def test_negative_amount():

    data = pd.DataFrame({
        "date": ["2026-12-01"],
        "description": ["Test transaction"],
        "credit": [-1000],
        "debit": [0]
    })

    with pytest.raises(ValueError):

        analyze_transactions(data)


def test_sample_csv_monthly_revenue_and_expenses():
    sample_path = (
        Path(__file__).resolve().parents[1]
        / "sample_data"
        / "sample_transactions.csv"
    )
    report = analyze_transactions(pd.read_csv(sample_path))

    assert report["total_inflows"] == 1110000
    assert report["total_outflows"] == 387500
    assert report["net_cash_flow"] == 722500
    assert report["profitability"]["sales_revenue"] == 1010000
    assert report["profitability"]["gross_profit"] == 860000
    assert report["profitability"]["operating_profit"] == 647500
    assert report["profitability"]["estimated_net_profit"] == 642500
    assert report["cash_position"]["closing_balance"] == 722500
    assert report["category_totals"] == {
        "cost_of_goods_sold": -150000,
        "interest_expense": -5000,
        "loan_proceeds": 100000,
        "loan_repayment": -20000,
        "operating_expense": -212500,
        "sales_revenue": 1010000,
    }
    assert report["monthly_breakdown"] == [
        {
            "month": "2026-10",
            "total_inflows": 400000,
            "total_outflows": 115000,
            "monthly_revenue": 400000,
            "monthly_expenses": 115000,
            "net_cash_flow": 285000,
        },
        {
            "month": "2026-11",
            "total_inflows": 410000,
            "total_outflows": 52500,
            "monthly_revenue": 410000,
            "monthly_expenses": 52500,
            "net_cash_flow": 357500,
        },
        {
            "month": "2026-12",
            "total_inflows": 300000,
            "total_outflows": 220000,
            "monthly_revenue": 200000,
            "monthly_expenses": 200000,
            "net_cash_flow": 80000,
        },
    ]