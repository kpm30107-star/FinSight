import json
from pathlib import Path

import pandas as pd

from ai_core.financial_analysis import analyze_transactions
from ai_core.ollama_client import (
    explain_financial_report,
    OllamaUnavailableError
)


# Find the main project directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Locate our sample CSV file
CSV_PATH = (
    PROJECT_ROOT
    / "sample_data"
    / "sample_transactions.csv"
)


def main():

    print("\nMSME CREDIT INTELLIGENCE")
    print("=" * 40)

    # Read the sample CSV
    transactions = pd.read_csv(CSV_PATH)

    print("\nFinancial data loaded successfully.")

    # Perform financial calculations
    opening_balance = 100000

    report = analyze_transactions(
        transactions,
        opening_balance
    )

    print("\nFINANCIAL REPORT")
    print("=" * 40)

    print(json.dumps(report, indent=4))

    # Send financial results to the LLM
    print("\nGenerating AI explanation...")

    try:

        explanation = explain_financial_report(report)

        print("\nAI FINANCIAL ANALYSIS")
        print("=" * 40)

        print(explanation)

    except OllamaUnavailableError as error:

        print("\nAI SERVICE UNAVAILABLE")
        print(error)

        print(
            "\nThe financial calculations were successful, "
            "but the AI explanation could not be generated."
        )


if __name__ == "__main__":
    main()