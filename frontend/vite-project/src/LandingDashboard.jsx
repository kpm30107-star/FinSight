import { useEffect, useRef, useState } from "react";
import "./LandingDashboard.css";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(value || 0);
}

function formatDate(value) {
    if (!value) {
        return "";
    }

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

function formatAmount(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? formatCurrency(value)
        : "Not available";
}

function LandingDashboard({
    refreshKey,
    selectedBusinessId,
    onBusinessSelect,
    onStartNewBusiness,
}) {
    const [businesses, setBusinesses] = useState([]);
    const [financialReports, setFinancialReports] = useState([]);
    const [creditAssessments, setCreditAssessments] = useState([]);
    const [assessmentBusinessId, setAssessmentBusinessId] = useState(null);
    const [businessLoading, setBusinessLoading] = useState(true);
    const [assessmentLoading, setAssessmentLoading] = useState(false);
    const [error, setError] = useState("");
    const hasLoadedBusinesses = useRef(false);

    useEffect(() => {
        let isCurrent = true;

        async function fetchBusinesses() {
            setBusinessLoading(true);
            setError("");

            try {
                const response = await fetch(`${API_BASE_URL}/api/businesses`);
                if (!response.ok) {
                    throw new Error("Could not load saved businesses.");
                }

                const data = await response.json();
                if (!isCurrent) {
                    return;
                }

                setBusinesses(data);
                const selected = data.find(
                    (business) => business.id === selectedBusinessId
                );

                if (selected) {
                    onBusinessSelect(selected);
                } else if (!hasLoadedBusinesses.current && data[0]) {
                    onBusinessSelect(data[0]);
                }
                hasLoadedBusinesses.current = true;
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.message);
                }
            } finally {
                if (isCurrent) {
                    setBusinessLoading(false);
                }
            }
        }

        void fetchBusinesses();

        return () => {
            isCurrent = false;
        };
    }, [refreshKey, selectedBusinessId, onBusinessSelect]);

    const selectedBusiness = businesses.find(
        (business) => business.id === selectedBusinessId
    ) || null;

    useEffect(() => {
        if (!selectedBusiness) {
            return;
        }

        let isCurrent = true;

        async function fetchAssessments() {
            setAssessmentLoading(true);
            setAssessmentBusinessId(null);
            setFinancialReports([]);
            setCreditAssessments([]);
            setError("");

            try {
                const [financialResponse, creditResponse] = await Promise.all([
                    fetch(
                        `${API_BASE_URL}/api/businesses/${selectedBusiness.id}/financial-reports/`
                    ),
                    fetch(
                        `${API_BASE_URL}/api/businesses/${selectedBusiness.id}/credit-assessments/`
                    ),
                ]);

                if (!financialResponse.ok || !creditResponse.ok) {
                    throw new Error("Could not load the latest assessment status.");
                }

                const [financialData, creditData] = await Promise.all([
                    financialResponse.json(),
                    creditResponse.json(),
                ]);

                if (isCurrent) {
                    setFinancialReports(financialData);
                    setCreditAssessments(creditData);
                    setAssessmentBusinessId(selectedBusiness.id);
                }
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.message);
                }
            } finally {
                if (isCurrent) {
                    setAssessmentLoading(false);
                }
            }
        }

        void fetchAssessments();

        return () => {
            isCurrent = false;
        };
    }, [selectedBusiness, refreshKey]);

    const assessmentsMatchSelectedBusiness =
        selectedBusiness &&
        assessmentBusinessId === selectedBusiness.id;
    const latestFinancialReport = assessmentsMatchSelectedBusiness
        ? financialReports[0]
        : null;
    const latestCreditAssessment = assessmentsMatchSelectedBusiness
        ? creditAssessments[0]
        : null;
    const reportData = latestFinancialReport?.report_data;
    const profitability = reportData?.profitability || {};
    const cashPosition = reportData?.cash_position || {};
    const creditData =
        latestCreditAssessment?.assessment_data || reportData?.creditworthiness;
    const projectedDscr =
        creditData?.repayment_capacity?.projected_dscr;
    const isAssessmentLoading =
        Boolean(selectedBusiness) && assessmentLoading;
    const recentActivities = [
        latestFinancialReport && {
            id: `financial-${latestFinancialReport.id}`,
            label: "Financial analysis completed",
            createdAt: latestFinancialReport.created_at,
            tone: "financial",
            href: `#financial-report-${latestFinancialReport.id}`,
        },
        latestCreditAssessment && {
            id: `credit-${latestCreditAssessment.id}`,
            label: "Credit assessment completed",
            createdAt: latestCreditAssessment.created_at,
            tone: "credit",
            href: `#credit-assessment-${latestCreditAssessment.id}`,
        },
    ]
        .filter(Boolean)
        .sort((first, second) =>
            new Date(second.createdAt) - new Date(first.createdAt)
        );

    function renderStatus(record, loading, failed) {
        if (loading) {
            return { label: "Checking status", tone: "loading" };
        }
        if (failed) {
            return { label: "Unavailable", tone: "error" };
        }
        if (record) {
            return { label: "Completed", tone: "complete" };
        }
        return { label: "Not started", tone: "pending" };
    }

    const financialStatus = renderStatus(
        latestFinancialReport,
        isAssessmentLoading,
        Boolean(error)
    );
    const creditStatus = renderStatus(
        latestCreditAssessment,
        isAssessmentLoading,
        Boolean(error)
    );

    return (
        <section className="landing-dashboard" id="overview">
            <div className="landing-welcome">
                <div className="landing-welcome-copy">
                    <p className="landing-eyebrow">YOUR BUSINESS AT A GLANCE</p>
                    <h2>Welcome back</h2>
                    <p>
                        A clear view of your business profile and financial
                        readiness, all in one place.
                    </p>
                </div>
                <label className="landing-business-select">
                    <span>Selected business</span>
                    <select
                        value={selectedBusiness?.id ?? ""}
                        disabled={businessLoading || businesses.length === 0}
                        onChange={(event) => {
                            const selected = businesses.find(
                                (business) =>
                                    String(business.id) === event.target.value
                            );
                            onBusinessSelect(selected || null);
                        }}
                    >
                        <option value="">
                            {businesses.length ? "Select a business" : "No saved businesses"}
                        </option>
                        {businesses.map((business) => (
                            <option key={business.id} value={business.id}>
                                {business.business_name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {error && <p className="landing-error" role="alert">{error}</p>}

            <div className="landing-profile-card">
                <div className="landing-business-heading">
                    <div className="landing-business-mark" aria-hidden="true">
                        {selectedBusiness?.business_name?.slice(0, 1) || "B"}
                    </div>
                    <div>
                        <p className="landing-eyebrow">BUSINESS PROFILE</p>
                        <h3>
                            {businessLoading
                                ? "Loading business..."
                                : selectedBusiness?.business_name || "No business selected"}
                        </h3>
                    </div>
                </div>
                <div className="landing-profile-details">
                    <div>
                        <span>Business type</span>
                        <strong>{selectedBusiness?.business_type || "—"}</strong>
                    </div>
                    <div>
                        <span>Stage</span>
                        <strong>{selectedBusiness?.business_stage || "—"}</strong>
                    </div>
                    <div>
                        <span>Annual turnover</span>
                        <strong>
                            {selectedBusiness
                                ? formatCurrency(selectedBusiness.annual_turnover)
                                : "—"}
                        </strong>
                    </div>
                </div>
            </div>

            <div className="landing-assessments">
                <article className="landing-assessment-card">
                    <div className="landing-assessment-icon financial-icon" aria-hidden="true">
                        ↗
                    </div>
                    <div className="landing-assessment-content">
                        <span className="landing-assessment-label">
                            FINANCIAL ANALYSIS
                        </span>
                        <h3>Latest financial analysis</h3>
                        <p>
                            {latestFinancialReport
                                ? `Updated ${formatDate(latestFinancialReport.created_at)}`
                                : "Your latest report will appear here"}
                        </p>
                    </div>
                    <span className={`landing-status ${financialStatus.tone}`}>
                        <span aria-hidden="true" />
                        {financialStatus.label}
                    </span>
                </article>

                <article className="landing-assessment-card">
                    <div className="landing-assessment-icon credit-icon" aria-hidden="true">
                        ✓
                    </div>
                    <div className="landing-assessment-content">
                        <span className="landing-assessment-label">
                            CREDIT READINESS
                        </span>
                        <h3>Latest credit assessment</h3>
                        <p>
                            {latestCreditAssessment
                                ? `Updated ${formatDate(latestCreditAssessment.created_at)}`
                                : "Your latest assessment will appear here"}
                        </p>
                    </div>
                    <span className={`landing-status ${creditStatus.tone}`}>
                        <span aria-hidden="true" />
                        {creditStatus.label}
                    </span>
                </article>
            </div>

            {isAssessmentLoading ? (
                <div className="landing-analysis-empty">
                    <div className="landing-empty-icon" aria-hidden="true">↗</div>
                    <div>
                        <h3>Loading latest analysis</h3>
                        <p>Financial and credit metrics will appear when the saved records load.</p>
                    </div>
                </div>
            ) : error ? (
                <div className="landing-analysis-empty">
                    <div className="landing-empty-icon" aria-hidden="true">!</div>
                    <div>
                        <h3>Analysis status is unavailable</h3>
                        <p>We could not confirm whether this business has saved financial records.</p>
                    </div>
                </div>
            ) : latestFinancialReport ? (
                <div className="landing-metrics" aria-label="Latest analysis metrics">
                    <article className="landing-metric-card">
                        <span className="landing-metric-icon revenue-metric" aria-hidden="true">↗</span>
                        <p>Total revenue</p>
                        <strong>{formatAmount(profitability.sales_revenue)}</strong>
                        <span className="landing-metric-caption">From latest analysis</span>
                    </article>
                    <article className="landing-metric-card">
                        <span className="landing-metric-icon profit-metric" aria-hidden="true">₹</span>
                        <p>Estimated net profit</p>
                        <strong>{formatAmount(profitability.estimated_net_profit)}</strong>
                        <span className="landing-metric-caption">Estimated, not audited</span>
                    </article>
                    <article className="landing-metric-card">
                        <span className="landing-metric-icon cash-metric" aria-hidden="true">◉</span>
                        <p>Closing cash balance</p>
                        <strong>{formatAmount(cashPosition.closing_balance)}</strong>
                        <span className="landing-metric-caption">Latest reporting period</span>
                    </article>
                    <article className="landing-metric-card">
                        <span className="landing-metric-icon dscr-metric" aria-hidden="true">▥</span>
                        <p>Projected DSCR</p>
                        <strong>
                            {typeof projectedDscr === "number" && Number.isFinite(projectedDscr)
                                ? `${projectedDscr.toFixed(2)}×`
                                : "Not available"}
                        </strong>
                        <span className="landing-metric-caption">Indicative repayment capacity</span>
                    </article>
                </div>
            ) : (
                <div className="landing-analysis-empty">
                    <div className="landing-empty-icon" aria-hidden="true">↗</div>
                    <div>
                        <h3>No financial analysis yet</h3>
                        <p>
                            Run an analysis to see revenue, estimated profit,
                            closing cash and projected DSCR here.
                        </p>
                    </div>
                    <a className="landing-empty-action" href="#upload">
                        Analyse financial statements
                    </a>
                </div>
            )}

            <div className="landing-dashboard-lower">
                <section className="landing-summary-card" aria-labelledby="latest-summary-title">
                    <div className="landing-section-heading">
                        <div>
                            <p className="landing-eyebrow">OVERVIEW</p>
                            <h3 id="latest-summary-title">Latest analysis summary</h3>
                        </div>
                        {latestFinancialReport && (
                            <span className="landing-summary-date">
                                {formatDate(latestFinancialReport.created_at)}
                            </span>
                        )}
                    </div>
                    {latestFinancialReport ? (
                        <>
                            <p className="landing-summary-copy">
                                {reportData?.transaction_count ?? "Your uploaded"}{" "}
                                {reportData?.transaction_count === 1 ? "transaction" : "transactions"}{" "}
                                analyzed. Cash flow is{" "}
                                <strong>{reportData?.cash_flow_status || "available"}</strong>.
                            </p>
                            <div className="landing-summary-facts">
                                <span>
                                    Net cash flow
                                    <strong>{formatAmount(cashPosition.net_cash_flow)}</strong>
                                </span>
                                <span>
                                    Credit assessment
                                    <strong>{latestCreditAssessment ? "Completed" : "Not available"}</strong>
                                </span>
                            </div>
                        </>
                    ) : (
                        <p className="landing-summary-copy">
                            Your latest analysis and key findings will appear here after you
                            upload and analyze a financial statement.
                        </p>
                    )}
                </section>

                <section className="landing-activity-card" aria-labelledby="recent-activity-title">
                    <div className="landing-section-heading">
                        <div>
                            <p className="landing-eyebrow">HISTORY</p>
                            <h3 id="recent-activity-title">Recent activity</h3>
                        </div>
                    </div>
                    {recentActivities.length ? (
                        <ul className="landing-activity-list">
                            {recentActivities.map((activity) => (
                                <li key={activity.id}>
                                    <span className={`landing-activity-marker ${activity.tone}`} aria-hidden="true" />
                                    <a className="landing-activity-label" href={activity.href}>
                                        {activity.label}
                                    </a>
                                    <time dateTime={activity.createdAt}>
                                        {formatDate(activity.createdAt)}
                                    </time>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="landing-summary-copy">
                            No recent activity yet. Your completed analyses will be listed here.
                        </p>
                    )}
                </section>
            </div>

            <section className="landing-quick-actions" aria-label="Quick actions">
                <div className="landing-section-heading">
                    <div>
                        <p className="landing-eyebrow">GET STARTED</p>
                        <h3>Quick actions</h3>
                    </div>
                    <button
                        type="button"
                        className="landing-action primary-action"
                        onClick={onStartNewBusiness}
                    >
                        <span aria-hidden="true">＋</span>
                        Start a new business analysis
                    </button>
                </div>
                <div className="landing-action-grid">
                    <a href="#upload" className="landing-action primary-action">
                        <span aria-hidden="true">↗</span>
                        Analyse Financial Statements
                    </a>
                    <a href="#credit-inputs" className="landing-action">
                        <span aria-hidden="true">₹</span>
                        Check Creditworthiness
                    </a>
                    <a href="#scheme-assistant" className="landing-action">
                        <span aria-hidden="true">✦</span>
                        Ask AI Scheme Assistant
                    </a>
                    <a href="#reports" className="landing-action">
                        <span aria-hidden="true">▤</span>
                        View Reports
                    </a>
                </div>
            </section>

            {!businessLoading && businesses.length === 0 && (
                <p className="landing-empty">
                    Register or analyze a business below to get started. Your
                    saved businesses and assessment statuses will show here.
                </p>
            )}
        </section>
    );
}

export default LandingDashboard;
