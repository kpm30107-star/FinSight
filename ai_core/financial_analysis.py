import math

import pandas as pd


def analyze_transactions(
    data: pd.DataFrame,
    opening_balance: float = 0.0,
) -> dict:
    """Analyze transaction inflows, outflows, profitability and cash position."""

    required_columns = ["date", "description", "credit", "debit"]
    for column in required_columns:
        if column not in data.columns:
            raise ValueError(f"Missing required column: {column}")

    if data.empty:
        raise ValueError("The uploaded CSV is empty.")

    if opening_balance is None:
        raise ValueError("Opening balance cannot be negative.")
    try:
        opening_balance_value = float(opening_balance)
    except (TypeError, ValueError):
        raise ValueError("Opening balance must be a valid number.")
    if not math.isfinite(opening_balance_value) or opening_balance_value < 0:
        raise ValueError("Opening balance cannot be negative.")

    data = data.copy()
    data["date"] = pd.to_datetime(data["date"], errors="coerce")
    data["credit"] = pd.to_numeric(data["credit"], errors="coerce")
    data["debit"] = pd.to_numeric(data["debit"], errors="coerce")

    if data["date"].isna().any():
        raise ValueError("One or more dates are invalid.")
    if data["credit"].isna().any():
        raise ValueError("Credit column contains invalid values.")
    if data["debit"].isna().any():
        raise ValueError("Debit column contains invalid values.")
    if (data["credit"] < 0).any():
        raise ValueError("Credit amounts cannot be negative.")
    if (data["debit"] < 0).any():
        raise ValueError("Debit amounts cannot be negative.")
    if (
        data["credit"].isin([float("inf"), float("-inf")]).any()
        or data["debit"].isin([float("inf"), float("-inf")]).any()
    ):
        raise ValueError("Credit and debit amounts must be finite numbers.")

    if "category" not in data.columns:
        data["category"] = "uncategorized"
    data["category"] = (
        data["category"]
        .fillna("uncategorized")
        .astype(str)
        .str.strip()
        .str.lower()
    )

    operating_expense_categories = [
        "operating_expense",
        "operating_expenses",
        "office_expense",
        "rent",
        "utilities",
        "salary",
        "salaries",
    ]
    tax_expense_categories = ["tax", "tax_expense"]

    total_inflows = float(data["credit"].sum())
    total_outflows = float(data["debit"].sum())
    net_cash_flow = total_inflows - total_outflows
    closing_balance = opening_balance_value + net_cash_flow

    sales_revenue = float(
        data.loc[data["category"] == "sales_revenue", "credit"].sum()
    )
    cost_of_goods_sold = float(
        data.loc[data["category"] == "cost_of_goods_sold", "debit"].sum()
    )
    operating_expenses = float(
        data.loc[
            data["category"].isin(operating_expense_categories),
            "debit",
        ].sum()
    )
    interest_expense = float(
        data.loc[data["category"] == "interest_expense", "debit"].sum()
    )
    tax_expense = float(
        data.loc[data["category"].isin(tax_expense_categories), "debit"].sum()
    )
    other_income = float(
        data.loc[
            data["category"].isin(["other_income", "investment_income"]),
            "credit",
        ].sum()
    )
    loan_proceeds = float(
        data.loc[data["category"] == "loan_proceeds", "credit"].sum()
    )
    loan_principal_repaid = float(
        data.loc[
            data["category"].isin(["loan_repayment", "loan_principal_repayment"]),
            "debit",
        ].sum()
    )

    gross_profit = sales_revenue - cost_of_goods_sold
    operating_profit = gross_profit - operating_expenses
    estimated_net_profit = (
        operating_profit - interest_expense - tax_expense
    )

    category_totals = {}
    for category, rows in data.groupby("category", sort=True):
        category_credit = float(rows["credit"].sum())
        category_debit = float(rows["debit"].sum())
        category_totals[str(category)] = round(
            category_credit - category_debit,
            2,
        )

    data["month"] = data["date"].dt.to_period("M").astype(str)
    data["monthly_revenue"] = data["credit"].where(
        data["category"] == "sales_revenue",
        0,
    )
    expense_categories = [
        "cost_of_goods_sold",
        *operating_expense_categories,
        "interest_expense",
        *tax_expense_categories,
    ]
    data["monthly_expenses"] = data["debit"].where(
        data["category"].isin(expense_categories),
        0,
    )
    monthly_data = (
        data.groupby("month", sort=True)
        .agg(
            total_inflows=("credit", "sum"),
            total_outflows=("debit", "sum"),
            monthly_revenue=("monthly_revenue", "sum"),
            monthly_expenses=("monthly_expenses", "sum"),
        )
        .reset_index()
    )
    monthly_data["net_cash_flow"] = (
        monthly_data["total_inflows"] - monthly_data["total_outflows"]
    )

    monthly_breakdown = [
        {
            "month": row["month"],
            "total_inflows": round(float(row["total_inflows"]), 2),
            "total_outflows": round(float(row["total_outflows"]), 2),
            "monthly_revenue": round(float(row["monthly_revenue"]), 2),
            "monthly_expenses": round(float(row["monthly_expenses"]), 2),
            "net_cash_flow": round(float(row["net_cash_flow"]), 2),
        }
        for _, row in monthly_data.iterrows()
    ]

    if net_cash_flow > 0:
        cash_flow_status = "Positive"
    elif net_cash_flow < 0:
        cash_flow_status = "Negative"
    else:
        cash_flow_status = "Break-even"

    return {
        "currency": "INR",
        "transaction_count": int(len(data)),
        "total_inflows": round(total_inflows, 2),
        "total_outflows": round(total_outflows, 2),
        "net_cash_flow": round(net_cash_flow, 2),
        "cash_flow_status": cash_flow_status,
        "average_monthly_cash_flow": round(
            float(monthly_data["net_cash_flow"].mean()),
            2,
        ),
        "positive_cash_flow_months": int(
            (monthly_data["net_cash_flow"] > 0).sum()
        ),
        "negative_cash_flow_months": int(
            (monthly_data["net_cash_flow"] < 0).sum()
        ),
        "monthly_breakdown": monthly_breakdown,
        "profitability": {
            "sales_revenue": round(sales_revenue, 2),
            "cost_of_goods_sold": round(cost_of_goods_sold, 2),
            "gross_profit": round(gross_profit, 2),
            "operating_expenses": round(operating_expenses, 2),
            "operating_profit": round(operating_profit, 2),
            "interest_expense": round(interest_expense, 2),
            "tax_expense": round(tax_expense, 2),
            "other_income": round(other_income, 2),
            "estimated_net_profit": round(estimated_net_profit, 2),
        },
        "category_totals": category_totals,
        "cash_position": {
            "opening_balance": round(opening_balance_value, 2),
            "total_inflows": round(total_inflows, 2),
            "total_outflows": round(total_outflows, 2),
            "net_cash_flow": round(net_cash_flow, 2),
            "closing_balance": round(closing_balance, 2),
        },
        "loan_information": {
            "loan_proceeds": round(loan_proceeds, 2),
            "loan_principal_repaid": round(loan_principal_repaid, 2),
        },
        "data_note": (
            "This report estimates cash movement and profitability from the "
            "uploaded transactions. It does not establish audited profit, "
            "loan eligibility or repayment capacity."
        ),
        "limitations": [
            "Sales revenue excludes loan proceeds and owner contributions.",
            "Profit estimates are based only on the categories supplied.",
            "Cash flow and profit are not the same measure.",
            "The credit assessment is not a loan approval or lending decision.",
        ],
    }
