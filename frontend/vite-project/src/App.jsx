import HistoryDashboard from "./HistoryDashboard";
import LandingDashboard from "./LandingDashboard";
import CreditworthinessDashboard from "./CreditworthinessDashboard";
import SchemeAssistant from "./SchemeAssistant";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
    Bot,
    Building2,
    ChartLine,
    FileText,
    Gauge,
    History,
    LayoutDashboard,
} from "lucide-react";

const FinancialCharts = lazy(() => import("./FinancialCharts"));
const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const navigationItems = [
    { label: "Dashboard", href: "#overview", icon: LayoutDashboard },
    { label: "Business Profile", href: "#business-profile", icon: Building2 },
    { label: "Financial Analysis", href: "#financial-analysis", icon: ChartLine },
    { label: "Creditworthiness", href: "#creditworthiness", icon: Gauge },
    { label: "Scheme Assistant", href: "#scheme-assistant", icon: Bot },
    { label: "Reports", href: "#reports", icon: FileText },
    { label: "History", href: "#history", icon: History },
];

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(value || 0);
}

function App() {
    const [file, setFile] = useState(null);
    const fileInputRef = useRef(null);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [backendStatus, setBackendStatus] = useState("checking");
    const [schemeQuestion, setSchemeQuestion] = useState("");
    const [schemeLoading, setSchemeLoading] = useState(false);
    const [schemeMessages, setSchemeMessages] = useState([]);
    const [schemeError, setSchemeError] = useState("");
    const [businessName, setBusinessName] = useState("");
    const [businessType, setBusinessType] = useState("Manufacturing");
    const [businessStage, setBusinessStage] = useState("Existing");
    const [businessState, setBusinessState] = useState("");
    const [annualTurnover, setAnnualTurnover] = useState("");
    const [projectCost, setProjectCost] = useState("");
    const [udyamRegistered, setUdyamRegistered] = useState("Unknown");
    const [applicantAge, setApplicantAge] = useState("");
    const [educationLevel, setEducationLevel] = useState("");
    const [hasCapitalExpenditure, setHasCapitalExpenditure] = useState("Unknown");
    const [receivedGovernmentSubsidy, setReceivedGovernmentSubsidy] = useState("Unknown");
    const [familyMemberReceivedPmegp, setFamilyMemberReceivedPmegp] = useState("Unknown");
    const [openingBalance, setOpeningBalance] = useState("");
    const [existingLoanBalance, setExistingLoanBalance] = useState("0");
    const [existingMonthlyPrincipal, setExistingMonthlyPrincipal] = useState("0");
    const [existingMonthlyInterest, setExistingMonthlyInterest] = useState("0");
    const [proposedLoanAmount, setProposedLoanAmount] = useState("0");
    const [proposedInterestRate, setProposedInterestRate] = useState("12");
    const [proposedTenureMonths, setProposedTenureMonths] = useState("24");
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
    const [businessId, setBusinessId] = useState(null);
    const [activeSection, setActiveSection] = useState(
        () => window.location.hash || "#overview"
    );

    const selectBusiness = useCallback((business) => {
        setBusinessId(business?.id ?? null);
        if (!business) {
            return;
        }

        setBusinessName(business.business_name || "");
        setBusinessType(business.business_type || "Manufacturing");
        setBusinessStage(business.business_stage || "Existing");
        setBusinessState(business.state || "");
        setAnnualTurnover(String(business.annual_turnover || ""));
        setProjectCost(String(business.project_cost || ""));
        setUdyamRegistered(business.udyam_registered || "Unknown");
    }, []);

    function startNewBusinessAnalysis() {
        setBusinessId(null);
        setBusinessName("");
        setBusinessType("Manufacturing");
        setBusinessStage("Existing");
        setBusinessState("");
        setAnnualTurnover("");
        setProjectCost("");
        setUdyamRegistered("Unknown");
        setApplicantAge("");
        setEducationLevel("");
        setHasCapitalExpenditure("Unknown");
        setReceivedGovernmentSubsidy("Unknown");
        setFamilyMemberReceivedPmegp("Unknown");
        setFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
        setOpeningBalance("");
        setExistingLoanBalance("0");
        setExistingMonthlyPrincipal("0");
        setExistingMonthlyInterest("0");
        setProposedLoanAmount("0");
        setProposedInterestRate("12");
        setProposedTenureMonths("24");
        setResult(null);
        setError("");
        setSchemeQuestion("");
        setSchemeMessages([]);
        setSchemeError("");
        document.getElementById("business-profile")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    }
    useEffect(() => {
        fetch(`${API_BASE_URL}/api/health`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Backend unavailable");
                }
                return response.json();
            })
            .then(() => setBackendStatus("online"))
            .catch(() => setBackendStatus("offline"));
    }, []);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visibleSection = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (first, second) =>
                            first.boundingClientRect.top -
                            second.boundingClientRect.top
                    )[0];

                if (visibleSection) {
                    setActiveSection(
                        visibleSection.target.id === "credit-inputs"
                            ? "#creditworthiness"
                            : `#${visibleSection.target.id}`
                    );
                }
            },
            { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
        );

        navigationItems.forEach(({ href, label }) => {
            const targetSelector =
                label === "Creditworthiness" && !result
                    ? "#credit-inputs"
                    : href;
            const target = document.querySelector(targetSelector);
            if (target) {
                observer.observe(target);
            }
        });

        return () => observer.disconnect();
    }, [result]);

    // Analyse uploaded CSV and loan details
    async function analyzeFile(event) {
        event.preventDefault();

        if (!file) {
            setError("Please choose a CSV file.");
            return;
        }
        if (!businessName.trim()) {
          setError("Please enter your business name.");
          return;
        }

        const numericValues = [
            openingBalance,
            existingLoanBalance,
            existingMonthlyPrincipal,
            existingMonthlyInterest,
            proposedLoanAmount,
            proposedInterestRate,
            proposedTenureMonths,
        ];

        if (numericValues.some((value) => value === "" || !Number.isFinite(Number(value)))) {
            setError("Please enter valid numbers in all financial fields.");
            return;
        }

        if (
            Number(openingBalance) < 0 ||
            Number(existingLoanBalance) < 0 ||
            Number(existingMonthlyPrincipal) < 0 ||
            Number(existingMonthlyInterest) < 0 ||
            Number(proposedLoanAmount) < 0 ||
            Number(proposedInterestRate) < 0 ||
            Number(proposedTenureMonths) <= 0
        ) {
            setError("Amounts and interest rates cannot be negative. Loan tenure must be greater than zero.");
            return;
        }

        setLoading(true);
        setError("");
        setResult(null);


        const formData = new FormData();

        formData.append("file", file);
        formData.append("opening_balance", openingBalance);

        formData.append("existing_loan_balance", existingLoanBalance);
        formData.append("existing_monthly_principal", existingMonthlyPrincipal);
        formData.append("existing_monthly_interest", existingMonthlyInterest);

        formData.append("proposed_loan_amount", proposedLoanAmount);
        formData.append("proposed_interest_rate", proposedInterestRate);
        formData.append("proposed_tenure_months", proposedTenureMonths);
        formData.append("business_name", businessName);
        formData.append("business_type", businessType);
        formData.append("business_stage", businessStage);
        formData.append("state", businessState);

        formData.append("annual_turnover", annualTurnover || "0");
        formData.append("project_cost", projectCost || "0");
        formData.append("udyam_registered", udyamRegistered);
        if (businessId !== null) {
            formData.append("business_id", businessId);
        }

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/analyze`,
                {
                    method: "POST",
                    body: formData,
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Could not analyse the financial data."
                );
            }

            setResult(data);
            if (data.saved_records?.business_id) {
              setBusinessId(data.saved_records.business_id);
}
            setHistoryRefreshKey((previous) => previous + 1);

        } catch (requestError) {
            setError(requestError.message);

        } finally {
            setLoading(false);
        }
    }

    const report = result?.report;

    const cash = report?.cash_position || {};
    const profit = report?.profitability || {};
    const credit = report?.creditworthiness;

    async function askSchemeQuestion(event) {
        event.preventDefault();

        const submittedQuestion = schemeQuestion.trim();
        if (!submittedQuestion) {
            setSchemeError("Please enter a scheme question.");
            return;
        }

        const requestQuestion =
            submittedQuestion.toLowerCase().includes("my eligibility assessment") &&
            !submittedQuestion.toLowerCase().includes("pmegp")
                ? `${submittedQuestion} Please assess this against the PMEGP eligibility rules for my profile.`
                : submittedQuestion;
        const messageId = `${Date.now()}-${schemeMessages.length}`;
        setSchemeMessages((messages) => [
            ...messages,
            {
                id: messageId,
                question: submittedQuestion,
                loading: true,
            },
        ]);
        setSchemeQuestion("");
        setSchemeLoading(true);
        setSchemeError("");

        try {
            const response = await fetch(`${API_BASE_URL}/api/scheme-question`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                
                body: JSON.stringify({
                  question: requestQuestion,
                  business_id: businessId,

                  business_profile: {
                    business_name: businessName,
                    business_type: businessType.toLowerCase(),
                    business_stage: businessStage.toLowerCase(),
                    state: businessState,

                    annual_turnover: Number(annualTurnover) || 0,
                    project_cost: Number(projectCost) || 0,

                    udyam_registered:
                      udyamRegistered === "Yes"
                        ? true
                        : udyamRegistered === "No"
                          ? false
                          : null,

                    age: applicantAge === "" ? null : Number(applicantAge),

                    education_level:
                      educationLevel === "" ? null : Number(educationLevel),

                    has_capital_expenditure:
                      hasCapitalExpenditure === "Yes"
                        ? true
                        : hasCapitalExpenditure === "No"
                          ? false
                          : null,

                    received_government_subsidy:
                      receivedGovernmentSubsidy === "Yes"
                        ? true
                        : receivedGovernmentSubsidy === "No"
                          ? false
                          : null,

                    family_member_received_pmegp:
                      familyMemberReceivedPmegp === "Yes"
                        ? true
                        : familyMemberReceivedPmegp === "No"
                          ? false
                          : null,

                    financial_summary: report
                      ? {
                          sales_revenue: report.profitability?.sales_revenue,
                          estimated_net_profit: report.profitability?.estimated_net_profit,
                          closing_balance: report.cash_position?.closing_balance,
                          average_monthly_cfads:
                            report.creditworthiness?.average_monthly_cfads,
                        }
                      : null,
                  },
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Could not answer the scheme question."
                );
            }

            setSchemeMessages((messages) =>
                messages.map((message) =>
                    message.id === messageId
                        ? { ...message, loading: false, result: data }
                        : message
                )
            );
            if (data.saved_records?.business_id) {
              setBusinessId(data.saved_records.business_id);
            }
            setHistoryRefreshKey((previous) => previous + 1);

        } catch (requestError) {
            setSchemeMessages((messages) =>
                messages.map((message) =>
                    message.id === messageId
                        ? {
                            ...message,
                            loading: false,
                            error: requestError.message,
                        }
                        : message
                )
            );

        } finally {
            setSchemeLoading(false);
        }
    }


    return (
        <div className="app-container">

            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-icon">₹</div>

                    <div>
                        <h2>FinSight</h2>
                        <p>MSME Credit Intelligence</p>
                    </div>
                </div>

                <nav>
                    {navigationItems.map(({ label, href, icon: Icon }) => {
                        const targetHref =
                            label === "Creditworthiness" && !result
                                ? "#credit-inputs"
                                : href;

                        return (
                            <a
                                key={href}
                                className={`nav-item${activeSection === href ? " active" : ""}`}
                                href={targetHref}
                                aria-current={activeSection === href ? "location" : undefined}
                                onClick={() => setActiveSection(href)}
                            >
                                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                                <span>{label}</span>
                            </a>
                        );
                    })}
                </nav>

                <div className="sidebar-bottom">

                    <div className="status-label">
                        <span
                            className={`status-dot ${backendStatus}`}
                        ></span>

                        Backend {backendStatus}
                    </div>

                    <p>Secure financial reporting</p>

                </div>

            </aside>


            <main className="main-content" id="workbench">

                <header className="topbar">

                    <div>
                        <p className="eyebrow">
                            FINANCIAL WORKBENCH
                        </p>

                        <h1>Financial Intelligence</h1>

                        <p className="subtitle">
                            Understand your business profitability,
                            expenses, cash position and repayment capacity.
                        </p>
                    </div>

                    <div className="profile">

                        <div className="profile-avatar">MS</div>

                        <div>
                            <strong>MSME Owner</strong>
                            <p>Business account</p>
                        </div>

                    </div>

                </header>

                <LandingDashboard
                    refreshKey={historyRefreshKey}
                    selectedBusinessId={businessId}
                    onBusinessSelect={selectBusiness}
                    onStartNewBusiness={startNewBusinessAnalysis}
                />

                <div className="business-profile" id="business-profile">
                        <div className="profile-section-heading">
                            <div>
                                <p className="eyebrow">BUSINESS DETAILS</p>
                                <h3>Business profile</h3>
                            </div>
                            <p>Provide a few details to assess relevant MSME scheme requirements.</p>
                        </div>

                        <div className="business-profile-grid">
                            <label>
                                Business name
                                <input
                                    type="text"
                                    value={businessName}
                                    onChange={(e) => {
                                        setBusinessName(e.target.value);
                                        setBusinessId(null);
                                    }}
                                    placeholder="Enter your business name"
                                    required
                                />
                            </label>

                            <label>
                                Business type
                                <select value={businessType} onChange={(event) => setBusinessType(event.target.value)}>
                                    <option value="Manufacturing">Manufacturing</option>
                                    <option value="Service">Service</option>
                                    <option value="Trading">Trading</option>
                                </select>
                            </label>

                            <label>
                                Business stage
                                <select value={businessStage} onChange={(event) => setBusinessStage(event.target.value)}>
                                    <option value="New">New business</option>
                                    <option value="Existing">Existing business</option>
                                </select>
                            </label>

                            <label>
                                State / Union Territory
                                <input
                                    type="text"
                                    value={businessState}
                                    onChange={(event) => setBusinessState(event.target.value)}
                                    placeholder="Example: Odisha"
                                />
                            </label>

                            <label>
                                Annual turnover (INR)
                                <input
                                    type="number"
                                    min="0"
                                    value={annualTurnover}
                                    onChange={(event) => setAnnualTurnover(event.target.value)}
                                    placeholder="Enter annual turnover"
                                />
                            </label>

                            <label>
                                Proposed project cost (INR)
                                <input
                                    type="number"
                                    min="0"
                                    value={projectCost}
                                    onChange={(event) => setProjectCost(event.target.value)}
                                    placeholder="Enter project cost"
                                />
                            </label>

                            <label>
                                Udyam registration
                                <select value={udyamRegistered} onChange={(event) => setUdyamRegistered(event.target.value)}>
                                    <option value="Unknown">Not sure</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                </select>
                            </label>

                            <label>
                                Applicant age
                                <input
                                    type="number"
                                    min="18"
                                    value={applicantAge}
                                    onChange={(event) => setApplicantAge(event.target.value)}
                                    placeholder="Enter applicant age"
                                />
                            </label>

                            <label>
                                Education level
                                <input
                                    type="number"
                                    min="0"
                                    value={educationLevel}
                                    onChange={(event) => setEducationLevel(event.target.value)}
                                    placeholder="Completed standard"
                                />
                            </label>

                            <label className="wide-field">
                                Does the project include capital expenditure?
                                <select value={hasCapitalExpenditure} onChange={(event) => setHasCapitalExpenditure(event.target.value)}>
                                    <option value="Unknown">Not sure</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                </select>
                            </label>

                            <label className="wide-field">
                                Received a government subsidy previously?
                                <select value={receivedGovernmentSubsidy} onChange={(event) => setReceivedGovernmentSubsidy(event.target.value)}>
                                    <option value="Unknown">Not sure</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                </select>
                            </label>

                            <label className="wide-field">
                                Eligible family member received PMEGP assistance?
                                <select value={familyMemberReceivedPmegp} onChange={(event) => setFamilyMemberReceivedPmegp(event.target.value)}>
                                    <option value="Unknown">Not sure</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                </select>
                            </label>
                        </div>
                    </div>

                    <SchemeAssistant
                        messages={schemeMessages}
                        question={schemeQuestion}
                        loading={schemeLoading}
                        error={schemeError}
                        onQuestionChange={setSchemeQuestion}
                        onSubmit={askSchemeQuestion}
                        onSuggestedQuestion={setSchemeQuestion}
                    />
                    

                <section className="upload-section" id="upload">

                    <div className="section-heading">

                        <div>
                            <p className="eyebrow">IMPORT DATA</p>

                            <h2>Upload transaction CSV</h2>

                            <p>
                                Required columns: date, description,
                                credit, debit, category
                            </p>
                        </div>

                        <div className="upload-icon">⇧</div>

                    </div>

                    <form onSubmit={analyzeFile}>

                        <label className="file-upload">

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".csv,text/csv"
                                onChange={(event) =>
                                    setFile(
                                        event.target.files[0] || null
                                    )
                                }
                            />

                            <span className="upload-symbol">⇧</span>

                            <strong>Choose a CSV file</strong>

                            <span>Maximum size: 5 MB</span>

                        </label>

                        {file && (
                            <p className="selected-file">
                                Selected: {file.name}
                            </p>
                        )}

                        <section>
                            <label className="opening-balance-field">
                            Opening balance (INR)

                            <input className="opening-balance-search"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Enter opening balance"
                                value={openingBalance}
                                onChange={(event) =>
                                    setOpeningBalance(event.target.value)
                                }
                            />
                            </label>
                        </section>
                      

                        <div className="loan-details-card" id="credit-inputs">
                            <div className="loan-details-heading">
                                <p className="eyebrow">PHASE 3</p>
                                <h3>Existing loan details</h3>
                                <p>Enter the current debt obligations of your business.</p>
                            </div>

                            <div className="loan-details-grid">
                                <label>
                                    Outstanding loan balance (INR)
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={existingLoanBalance}
                                        onChange={(event) =>
                                            setExistingLoanBalance(event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    Monthly principal repayment (INR)
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={existingMonthlyPrincipal}
                                        onChange={(event) =>
                                            setExistingMonthlyPrincipal(event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    Monthly interest payment (INR)
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={existingMonthlyInterest}
                                        onChange={(event) =>
                                            setExistingMonthlyInterest(event.target.value)
                                        }
                                    />
                                </label>
                            </div>
                        </div>


                        <div className="loan-details-card">
                            <div className="loan-details-heading">
                                <p className="eyebrow">LOAN SIMULATION</p>
                                <h3>Proposed loan details</h3>
                                <p>Enter the loan you want to evaluate.</p>
                            </div>

                            <div className="loan-details-grid">
                                <label>
                                    Proposed loan amount (INR)
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={proposedLoanAmount}
                                        onChange={(event) =>
                                            setProposedLoanAmount(event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    Annual interest rate (%)
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.1"
                                        value={proposedInterestRate}
                                        onChange={(event) =>
                                            setProposedInterestRate(event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    Loan tenure (months)
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={proposedTenureMonths}
                                        onChange={(event) =>
                                            setProposedTenureMonths(event.target.value)
                                        }
                                    />
                                </label>
                            </div>
                        </div>

                        {error && (
                            <p className="error-message" role="alert">
                                {error}
                            </p>
                        )}

                        <button
                            className="analyze-button"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Analysing..."
                                : "Analyse financial data"}
                        </button>

                    </form>

                </section>

                <div id="financial-analysis">
                    <div id="reports">
                {report ? (

                    <section className="results-section">

                      {result.saved_records && (
                          <div className="monthly-card">
                              <h3>Analysis saved successfully</h3>

                              <p>
                                  Your business and assessment records have been
                                  saved to the database.
                              </p>

                              <div className="monthly-list">
                                  <div className="month-info">
                                      <strong>Business ID</strong>
                                      <span>{result.saved_records.business_id}</span>
                                  </div>

                                  <div className="month-info">
                                      <strong>Financial report ID</strong>
                                      <span>{result.saved_records.financial_report_id}</span>
                                  </div>

                                  <div className="month-info">
                                      <strong>Credit assessment ID</strong>
                                      <span>{result.saved_records.credit_assessment_id}</span>
                                  </div>
                              </div>
                          </div>
                      )}


                        <div className="section-heading">
                            <div>
                                <p className="eyebrow">RESULTS</p>
                                <h2>Cash position</h2>
                            </div>
                        </div>

                        <div className="stats-grid">

                            <article className="stat-card">
                                <p>Opening balance</p>
                                <h3>
                                    {formatCurrency(cash.opening_balance)}
                                </h3>
                                <span>Starting cash position</span>
                            </article>

                            <article className="stat-card">
                                <p>Total inflows</p>
                                <h3 className="positive">
                                    {formatCurrency(cash.total_inflows)}
                                </h3>
                                <span>All recorded credits</span>
                            </article>

                            <article className="stat-card">
                                <p>Total outflows</p>
                                <h3 className="negative">
                                    {formatCurrency(cash.total_outflows)}
                                </h3>
                                <span>All recorded debits</span>
                            </article>

                            <article className="stat-card">
                                <p>Closing balance</p>
                                <h3>
                                    {formatCurrency(cash.closing_balance)}
                                </h3>
                                <span>Calculated cash balance</span>
                            </article>

                        </div>


                        <div className="section-heading">
                            <div>
                                <p className="eyebrow">
                                    BUSINESS PERFORMANCE
                                </p>
                                <h2>Profitability analysis</h2>
                            </div>
                        </div>

                        <div className="stats-grid">

                            <article className="stat-card">
                                <p>Sales revenue</p>
                                <h3 className="positive">
                                    {formatCurrency(profit.sales_revenue)}
                                </h3>
                                <span>Revenue from business sales</span>
                            </article>

                            <article className="stat-card">
                                <p>Cost of goods sold</p>
                                <h3 className="negative">
                                    {formatCurrency(profit.cost_of_goods_sold)}
                                </h3>
                                <span>Direct business costs</span>
                            </article>

                            <article className="stat-card">
                                <p>Gross profit</p>
                                <h3 className={
                                    profit.gross_profit >= 0
                                        ? "positive"
                                        : "negative"
                                }>
                                    {formatCurrency(profit.gross_profit)}
                                </h3>
                                <span>Revenue minus direct costs</span>
                            </article>

                            <article className="stat-card">
                                <p>Operating profit</p>
                                <h3 className={
                                    profit.operating_profit >= 0
                                        ? "positive"
                                        : "negative"
                                }>
                                    {formatCurrency(profit.operating_profit)}
                                </h3>
                                <span>Before interest and tax</span>
                            </article>

                            <article className="stat-card">
                                <p>Estimated net profit</p>
                                <h3 className={
                                    profit.estimated_net_profit >= 0
                                        ? "positive"
                                        : "negative"
                                }>
                                    {formatCurrency(profit.estimated_net_profit)}
                                </h3>
                                <span>After recorded interest and tax</span>
                            </article>

                            <article className="stat-card">
                                <p>Other income</p>
                                <h3>
                                    {formatCurrency(profit.other_income)}
                                </h3>
                                <span>Income outside sales</span>
                            </article>

                        </div>


                        <Suspense fallback={<p>Loading financial charts...</p>}>
                            <FinancialCharts report={report} />
                        </Suspense>


                        <section
                            className="results-section"
                            id="creditworthiness"
                        >

                            {credit ? (
                                <>
                                    <CreditworthinessDashboard credit={credit} />

                                    <details className="credit-calculation-details">
                                        <summary>View detailed loan calculation inputs</summary>
                                        <div className="credit-calculation-content">

                                    <div className="stats-grid">

                                        <article className="stat-card">
                                            <p>Existing DSCR</p>
                                            <h3>
                                                {credit.existing_debt.dscr ?? "N/A"}
                                            </h3>
                                            <span>
                                                Coverage of existing debt
                                            </span>
                                        </article>

                                        <article className="stat-card">
                                            <p>Projected DSCR</p>
                                            <h3>
                                                {credit.repayment_capacity.projected_dscr ?? "N/A"}
                                            </h3>
                                            <span>
                                                After proposed loan
                                            </span>
                                        </article>

                                        <article className="stat-card">
                                            <p>Proposed monthly EMI</p>
                                            <h3>
                                                {formatCurrency(
                                                    credit.proposed_loan.estimated_monthly_emi
                                                )}
                                            </h3>
                                            <span>
                                                Estimated monthly instalment
                                            </span>
                                        </article>

                                        <article className="stat-card">
                                            <p>Additional repayment headroom</p>
                                            <h3>
                                                {formatCurrency(
                                                    credit.repayment_capacity
                                                        .estimated_additional_monthly_headroom
                                                )}
                                            </h3>
                                            <span>
                                                At target DSCR of 1.25
                                            </span>
                                        </article>

                                        <article className="stat-card">
                                            <p>Average monthly CFADS</p>
                                            <h3>
                                                {formatCurrency(
                                                    credit.average_monthly_cfads
                                                )}
                                            </h3>
                                            <span>
                                                Cash available for debt service
                                            </span>
                                        </article>

                                        <article className="stat-card">
                                            <p>Existing outstanding debt</p>
                                            <h3>
                                                {formatCurrency(
                                                    credit.existing_debt.outstanding_balance
                                                )}
                                            </h3>
                                            <span>
                                                Current loan balance supplied
                                            </span>
                                        </article>

                                    </div>

                                    <section className="monthly-card">
                                        <h3>Existing debt obligations</h3>

                                        <div className="monthly-list">

                                            <div className="month-info">
                                                <strong>Monthly principal</strong>
                                                <span>
                                                    {formatCurrency(
                                                        credit.existing_debt.monthly_principal
                                                    )}
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Monthly interest</strong>
                                                <span>
                                                    {formatCurrency(
                                                        credit.existing_debt.monthly_interest
                                                    )}
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Total monthly debt service</strong>
                                                <span>
                                                    {formatCurrency(
                                                        credit.existing_debt.monthly_debt_service
                                                    )}
                                                </span>
                                            </div>

                                        </div>
                                    </section>


                                    <section className="monthly-card">
                                        <h3>Proposed loan simulation</h3>

                                        <div className="monthly-list">

                                            <div className="month-info">
                                                <strong>Loan amount</strong>
                                                <span>
                                                    {formatCurrency(
                                                        credit.proposed_loan.loan_amount
                                                    )}
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Annual interest rate</strong>
                                                <span>
                                                    {credit.proposed_loan.annual_interest_rate}%
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Loan tenure</strong>
                                                <span>
                                                    {credit.proposed_loan.tenure_months} months
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Projected total monthly debt service</strong>
                                                <span>
                                                    {formatCurrency(
                                                        credit.repayment_capacity
                                                            .projected_total_monthly_debt_service
                                                    )}
                                                </span>
                                            </div>

                                        </div>

                                    </section>

                                    <section className="monthly-card">

                                        <h3>Repayment capacity</h3>

                                        <p className="card-description">
                                            {credit.repayment_capacity.proposed_emi_within_headroom
                                                ? "The proposed EMI is within the estimated repayment headroom at the target DSCR."
                                                : "The proposed EMI exceeds the estimated repayment headroom at the target DSCR."
                                            }
                                        </p>

                                        <div className="monthly-list">

                                            <div className="month-info">
                                                <strong>Target DSCR</strong>
                                                <span>
                                                    {credit.repayment_capacity.target_dscr}
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Maximum monthly debt service</strong>
                                                <span>
                                                    {formatCurrency(
                                                        credit.repayment_capacity.maximum_monthly_debt_service
                                                    )}
                                                </span>
                                            </div>

                                            <div className="month-info">
                                                <strong>Proposed EMI within headroom?</strong>
                                                <span className={
                                                    credit.repayment_capacity.proposed_emi_within_headroom
                                                        ? "positive"
                                                        : "negative"
                                                }>
                                                    {credit.repayment_capacity.proposed_emi_within_headroom
                                                        ? "Yes"
                                                        : "No"
                                                    }
                                                </span>
                                            </div>

                                        </div>

                                    </section>

                                    <section className="monthly-card">

                                        <h3>Financial risk indicators</h3>

                                        <div className="monthly-list">

                                            {credit.risk_flags.map(
                                                (flag, index) => (
                                                    <p
                                                        className="error-message"
                                                        key={index}
                                                    >
                                                        {flag}
                                                    </p>
                                                )
                                            )}

                                        </div>

                                    </section>

                                    <section className="disclaimer">
                                        <strong>Credit assessment limitation</strong>
                                        <p>
                                            {credit.assessment_note}
                                        </p>
                                    </section>
                                        </div>
                                    </details>

                                </>
                            ) : (
                                <section className="disclaimer">
                                    Creditworthiness information was not
                                    returned by the backend. Check that
                                    Phase 3 is connected in main.py.
                                </section>
                            )}

                        </section>


                        <section className="ai-card financial-explanation">

                            <div className="ai-heading">

                                <div className="ai-icon">AI</div>

                                <div>
                                    <p className="eyebrow">
                                        AI-GENERATED INTERPRETATION
                                    </p>

                                    <h3>AI Business Insights</h3>
                                </div>

                                <span className={
                                    result.ai_status === "ready"
                                        ? "ai-ready"
                                        : "ai-warning"
                                }>
                                    {result.ai_status === "ready"
                                        ? "AI ready"
                                        : "AI unavailable"}
                                </span>

                            </div>

                            <p className="ai-insights-context">
                                These observations interpret the calculated financial
                                and credit metrics above. They do not change or replace
                                those results.
                            </p>

                            <div className="ai-explanation">
                              <ReactMarkdown>
                                  {result.ai_explanation || ""}
                              </ReactMarkdown>
                            </div>

                        </section>


                        <section className="disclaimer">

                            <strong>Important financial limitations</strong>

                            <ul>
                                {(report.limitations || []).map(
                                    (limitation, index) => (
                                        <li key={index}>
                                            {limitation}
                                        </li>
                                    )
                                )}
                            </ul>

                            <p>
                                This assessment is based on the
                                transactions and classifications
                                supplied. It is not an audited
                                financial statement or a lending
                                decision.
                            </p>

                        </section>

                    </section>

                ) : (

                    <section className="empty-state">

                        <div className="empty-icon">▦</div>

                        <h3>No report yet</h3>

                        <p>
                            Upload your business transaction CSV,
                            enter the opening balance and provide
                            loan details to generate a financial
                            assessment.
                        </p>

                    </section>

                )}
                    </div>
                </div>

                <HistoryDashboard
                    refreshKey={historyRefreshKey}
                    selectedBusinessId={businessId}
                    onBusinessSelect={selectBusiness}
                />

                <footer>
                    For business financial analysis —
                    not a credit decision
                </footer>

            </main>

        </div>
    );
}

export default App;
