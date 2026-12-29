# FinSight – AI-Powered MSME Credit Intelligence Platform
FinSight is an AI-powered financial intelligence platform designed to help Micro, Small and Medium Enterprises (MSMEs) understand their financial health, evaluate preliminary creditworthiness and discover relevant government schemes.
It combines financial data processing, Generative AI, Retrieval-Augmented Generation (RAG) and rule-based assessment to provide actionable business insights.

## Key Features
1. Financial Analysis
  - Upload transaction data through CSV files.
  - Analyse business income and expenses.
  - Calculate total inflows, outflows and net cash flow.
  - Evaluate gross profit, operating profit and estimated net profit.
  - Visualise financial performance through interactive charts.
  - Generate AI-powered financial explanations.

2. Creditworthiness Assessment
  - Calculate Cash Flow Available for Debt Service (CFADS).
  - Calculate existing and projected Debt Service Coverage Ratio (DSCR).
  - Estimate loan EMI.
  - Analyse repayment capacity and headroom.
  - Identify potential financial risk indicators.

3. AI Government Scheme Assistant
  - Ask questions about government schemes.
  - Retrieve relevant information from government scheme documents.
  - Generate contextual answers using Gemini.
  - Display supporting document references.
  - Provide preliminary PMEGP eligibility assessments.

4. Retrieval-Augmented Generation (RAG)
  - Process government scheme PDF documents.
  - Split documents into searchable chunks.
  - Generate embeddings.
  - Store and retrieve relevant information using ChromaDB.
  - Generate responses grounded in retrieved documents.

5. Business Management
  - Register and manage business profiles.
  - Store financial reports and credit assessments.
  - Maintain historical scheme assessments.
  - Retrieve previous business analyses.

6. AI Business Insights
  - Interpret calculated financial metrics.
  - Identify financial trends and potential concerns.
  - Generate business-focused observations.

7. Reports and Visualisation
  - Interactive financial charts.
  - Creditworthiness dashboard.
  - Financial summaries.

## Tech Stack
Component | Technology
Frontend | React, Vite, CSS
Backend | Python, FastAPI
Database | PostgreSQL
ORM | SQLAlchemy
Data Processing | Pandas
Generative AI | Google Gemini
AI Framework | LangChain
Vector Database | ChromaDB
RAG | Retrieval-Augmented Generation
Visualisation | Recharts

## Folder Structure
```text
FinSight/
|
|-- ai_core/
|   |-- financial_analysis.py
|   |-- credit_analysis.py
|   |-- scheme_rag.py
|   |-- eligibility_engine.py
|   |-- ingest_schemes.py
|
|-- backend/
|   |-- main.py
|   |-- business_routes.py
|   |-- report_routes.py
|   |-- credit_routes.py
|   |-- scheme_routes.py
|   |-- save_helpers.py
|
|-- database/
|   |-- db.py
|   |-- models.py
|   |-- init_db.py
|
|-- frontend/
|   |-- src/
|   |-- package.json
|
|-- knowledge_base/
|   |-- Government scheme PDF documents
|
|-- sample_data/
|-- tests/
|-- requirements.txt
|-- README.md
```

## Installation and Setup
### Prerequisites
- Python
- Node.js and npm
- PostgreSQL
- Google Gemini API key

### 1. Clone the repository
```bash
git clone https://github.com/kpm30107-star/FinSight.git
cd FinSight
```

### 2. Backend Setup
Create and activate a virtual environment:
```bash
python -m venv venv
```

Windows:
```bash
venv\Scripts\activate
```

Install dependencies:
```bash
pip install -r requirements.txt
```

Configure the required environment variables in a `.env` file, including PostgreSQL credentials and the Gemini API key. Use the variable names expected by the application.

Create the database tables:
```bash
python -m database.init_db
```

Start the FastAPI server:
```bash
python -m uvicorn backend.main:app --reload
```

Backend API documentation:
```text
http://localhost:8000/docs
```

### 3. Frontend Setup
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite, usually:
```text
http://localhost:5173
```

## Testing
Run the automated tests from the project root:
```bash
python -m pytest tests/ -v
```

## Important Notes
- Financial calculations are performed using Python and Pandas.
- Gemini is used for explanations and contextual insights, not as the source of financial calculations.
- Government scheme information is retrieved using RAG from the available knowledge base.
- PMEGP eligibility results are preliminary assessments based on implemented rules.
- Creditworthiness results are indicative and do not represent loan approval or a lending guarantee.
- Financial results depend on the accuracy and completeness of uploaded transaction data.

## Future Improvements
- Support for additional government schemes.
- Improved financial forecasting.
- More advanced financial risk analysis.
- Automated bank statement integration.
- Enhanced business benchmarking
