
def calculate_emi(principal, annual_interest_rate, tenure_months):
    """
    Calculate monthly EMI using the standard loan EMI formula.
    """

    if principal <= 0:
        return 0

    if tenure_months <= 0:
        raise ValueError("Loan tenure must be greater than zero.")

    monthly_rate = annual_interest_rate / (12 * 100)

    # If interest rate is zero, divide the principal equally.
    if monthly_rate == 0:
        return principal / tenure_months

    emi = (
        principal
        * monthly_rate
        * (1 + monthly_rate) ** tenure_months
        / ((1 + monthly_rate) ** tenure_months - 1)
    )

    return round(emi, 2)


def calculate_creditworthiness(
    financial_report,
    existing_loan_balance,
    existing_monthly_principal,
    existing_monthly_interest,
    proposed_loan_amount,
    proposed_interest_rate,
    proposed_tenure_months
):
    """
    Calculate indicative creditworthiness and repayment capacity.

    All calculations are based on the uploaded financial report
    and the loan information supplied by the user.
    """

    if min(
        existing_loan_balance,
        existing_monthly_principal,
        existing_monthly_interest,
        proposed_loan_amount,
        proposed_interest_rate
    ) < 0:
        raise ValueError("Loan amounts and interest rates cannot be negative.")

    if proposed_tenure_months <= 0:
        raise ValueError("Proposed loan tenure must be greater than zero.")

    profitability = financial_report["profitability"]

    # 1. Calculate cash available for debt service.
    # Excludes loan proceeds, owner contributions and loan repayments.
    cfads_for_period = (
        profitability["sales_revenue"]
        + profitability["other_income"]
        - profitability["cost_of_goods_sold"]
        - profitability["operating_expenses"]
        - profitability["tax_expense"]
    )

    # Determine the number of months covered by the report.
    monthly_data = financial_report.get("monthly_breakdown", [])
    months_covered = max(len(monthly_data), 1)

    average_monthly_cfads = cfads_for_period / months_covered

    # 2. Existing monthly debt service.
    existing_monthly_debt_service = (
        existing_monthly_principal + existing_monthly_interest
    )

    # 3. Existing DSCR.
    if existing_monthly_debt_service > 0:
        existing_dscr = (
            average_monthly_cfads / existing_monthly_debt_service
        )
    else:
        existing_dscr = None

    # 4. Calculate proposed loan EMI.
    proposed_emi = calculate_emi(
        proposed_loan_amount,
        proposed_interest_rate,
        proposed_tenure_months
    )

    # 5. Calculate DSCR after the proposed loan.
    total_monthly_debt_service = (
        existing_monthly_debt_service + proposed_emi
    )

    if total_monthly_debt_service > 0:
        projected_dscr = (
            average_monthly_cfads / total_monthly_debt_service
        )
    else:
        projected_dscr = None

    # 6. Estimate repayment headroom.
    # Uses a target DSCR of 1.25 as an indicative planning threshold.
    target_dscr = 1.25

    maximum_monthly_debt_service = max(
        average_monthly_cfads / target_dscr,
        0
    )

    repayment_headroom = max(
        maximum_monthly_debt_service
        - existing_monthly_debt_service,
        0
    )

    # 7. Identify financial risk indicators.
    risk_flags = []

    if average_monthly_cfads <= 0:
        risk_flags.append(
            "The business has no positive average monthly cash available for debt service."
        )

    if existing_dscr is not None and existing_dscr < 1:
        risk_flags.append(
            "Current cash available for debt service is insufficient to cover existing debt payments."
        )

    if projected_dscr is not None and projected_dscr < 1:
        risk_flags.append(
            "The proposed loan may make scheduled debt payments unaffordable."
        )
    elif projected_dscr is not None and projected_dscr < target_dscr:
        risk_flags.append(
            "Projected DSCR is below the indicative target of 1.25."
        )

    if existing_loan_balance > 0 and existing_monthly_debt_service == 0:
        risk_flags.append(
            "An outstanding loan balance was supplied, but no monthly repayment details were provided."
        )

    if proposed_loan_amount > 0 and proposed_emi > repayment_headroom:
        risk_flags.append(
            "The proposed EMI exceeds estimated repayment headroom at the target DSCR."
        )

    if len(monthly_data) < 3:
        risk_flags.append(
            "Fewer than three months of financial data are available. The assessment may not reflect long-term performance."
        )

    if not risk_flags:
        risk_flags.append(
            "No major repayment warning was identified using the supplied data. This is not a loan approval."
        )

    # 8. Return the credit assessment.
    return {
        "months_covered": months_covered,

        "cash_available_for_debt_service": round(
            cfads_for_period, 2
        ),

        "average_monthly_cfads": round(
            average_monthly_cfads, 2
        ),

        "existing_debt": {
            "outstanding_balance": round(existing_loan_balance, 2),
            "monthly_principal": round(existing_monthly_principal, 2),
            "monthly_interest": round(existing_monthly_interest, 2),
            "monthly_debt_service": round(
                existing_monthly_debt_service, 2
            ),
            "dscr": (
                round(existing_dscr, 2)
                if existing_dscr is not None else None
            )
        },

        "proposed_loan": {
            "loan_amount": round(proposed_loan_amount, 2),
            "annual_interest_rate": proposed_interest_rate,
            "tenure_months": proposed_tenure_months,
            "estimated_monthly_emi": proposed_emi
        },

        "repayment_capacity": {
            "target_dscr": target_dscr,
            "maximum_monthly_debt_service": round(
                maximum_monthly_debt_service, 2
            ),
            "estimated_additional_monthly_headroom": round(
                repayment_headroom, 2
            ),
            "projected_total_monthly_debt_service": round(
                total_monthly_debt_service, 2
            ),
            "projected_dscr": (
                round(projected_dscr, 2)
                if projected_dscr is not None else None
            ),
            "proposed_emi_within_headroom": (
                proposed_emi <= repayment_headroom
            )
        },

        "risk_flags": risk_flags,

        "assessment_note": (
            "This is an indicative assessment based on supplied "
            "transaction and loan data. It is not a lending decision."
        )
    }
