
import os
import json

from dotenv import load_dotenv

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser


load_dotenv()


class OllamaUnavailableError(Exception):
    pass


# 1. Initialise the Gemini model

api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

llm = ChatGoogleGenerativeAI(
    model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    google_api_key=api_key,
    temperature=0
)


# 2. Create the prompt template


prompt = ChatPromptTemplate.from_messages([

    (
        "system",
        """
        You are an AI financial analyst for small businesses.

        Provide AI Business Insights by interpreting the supplied financial
        report and its calculated creditworthiness metrics in simple language.

        Follow these rules:

        1. Use only facts and values present in the supplied report JSON.
        2. Never invent, estimate, or recalculate figures, trends, or ratios.
        3. Discuss a revenue trend only if monthly sales revenue values are
           explicitly present. Monthly total inflows are not monthly revenue.
        4. Discuss expense patterns only for expense categories and periods
           explicitly present. Do not infer missing category or monthly values.
        5. Explain gross profit, operating profit, and estimated net profit
           as reported; estimated net profit is not audited accounting profit.
        6. Explain opening balance, total inflows, total outflows, and closing
           balance as reported. Do not confuse loan proceeds with sales revenue
           or loan principal repayments with operating expenses.
        7. Interpret existing and projected DSCR, CFADS, proposed loan amount,
           estimated EMI, maximum monthly debt service, repayment headroom,
           and risk flags only when those values are present.
        8. Do not imply loan approval or rejection, or guarantee repayment
           capacity. Any credit observations are indicative only.
        9. Tie each concern or improvement suggestion to a supplied metric or
           risk flag. Do not make unsupported business or market claims.
        10. If information needed for an observation is absent, say that the
            supplied report does not include it instead of inferring it.

        Structure your response using:

        1. Financial overview
        2. Revenue and profitability observations
        3. Cash flow and expense observations
        4. Repayment capacity observations
        5. Potential areas to improve
        6. Data limitations

        """
    ),

    (
        "human",
        """
        Analyse this MSME financial report:

        {report}
        """
    )

])



# 3. Create the LangChain chain

chain = (
    prompt
    | llm
    | StrOutputParser()
)


# 4. Generate financial explanations

def explain_financial_report(report: dict) -> str:

    try:

        report_json = json.dumps(
            report,
            indent=4
        )

        explanation = chain.invoke({
            "report": report_json
        })

        return explanation

    except Exception as error:

        raise OllamaUnavailableError(
            f"Could not generate AI explanation: {error}"
        ) from error
