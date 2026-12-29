import { useEffect, useState } from "react";
import { SchemeResponse } from "./SchemeResponse";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(value || 0);
}

function HistoryDashboard({
    refreshKey,
    selectedBusinessId,
    onBusinessSelect
}) {
    const [businesses, setBusinesses] = useState([]);
    const selectedBusiness =
        selectedBusinessId === null || selectedBusinessId === undefined
            ? ""
            : String(selectedBusinessId);
    const [financialReports, setFinancialReports] = useState([]);
    const [creditAssessments, setCreditAssessments] = useState([]);
    const [schemeAssessments, setSchemeAssessments] = useState([]);
    const [loadedBusinessId, setLoadedBusinessId] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [businessLoading, setBusinessLoading] = useState(true);

    useEffect(() => {
        let isCurrent = true;

        async function fetchBusinesses() {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/businesses`
                );

                if (!response.ok) {
                    throw new Error("Could not load businesses.");
                }

                const data = await response.json();
                if (isCurrent) {
                    setBusinesses(data);
                    setError("");
                }
            } catch (error) {
                if (isCurrent) {
                    setError(error.message);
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
    }, [refreshKey]);

    useEffect(() => {
        if (!selectedBusiness) {
            return;
        }

        let isCurrent = true;

        async function fetchBusinessHistory() {
            setLoading(true);
            setLoadedBusinessId("");
            setFinancialReports([]);
            setCreditAssessments([]);
            setSchemeAssessments([]);
            setError("");

            try {
                const [
                    financialResponse,
                    creditResponse,
                    schemeResponse
                ] =
                    await Promise.all([
                        fetch(
                            `${API_BASE_URL}/api/businesses/${selectedBusiness}/financial-reports/`
                        ),
                        fetch(
                            `${API_BASE_URL}/api/businesses/${selectedBusiness}/credit-assessments/`
                        ),
                        fetch(
                            `${API_BASE_URL}/api/businesses/${selectedBusiness}/scheme-assessments/`
                        )
                    ]);

                if (
                    !financialResponse.ok ||
                    !creditResponse.ok ||
                    !schemeResponse.ok
                ) {
                    throw new Error("Could not load business history.");
                }

                const [
                    financialData,
                    creditData,
                    schemeData
                ] = await Promise.all([
                    financialResponse.json(),
                    creditResponse.json(),
                    schemeResponse.json()
                ]);

                if (isCurrent) {
                    setFinancialReports(financialData);
                    setCreditAssessments(creditData);
                    setSchemeAssessments(schemeData);
                    setLoadedBusinessId(selectedBusiness);
                }

            } catch (error) {
                if (isCurrent) {
                    setError(error.message);
                }

            } finally {
                if (isCurrent) {
                    setLoading(false);
                }
            }
        }

        void fetchBusinessHistory();

        return () => {
            isCurrent = false;
        };
    }, [selectedBusiness, refreshKey]);

    useEffect(() => {
        const targetId = window.location.hash.slice(1);
        if (
            loadedBusinessId &&
            (targetId.startsWith("financial-report-") ||
                targetId.startsWith("credit-assessment-"))
        ) {
            document.getElementById(targetId)?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }
    }, [loadedBusinessId, financialReports, creditAssessments]);

    return (
        <section className="history-dashboard" id="history">
            <h2>Business History</h2>

            <p>
                View previously saved financial and credit assessments.
            </p>

            {error && <p role="alert">{error}</p>}

            {businessLoading ? (
                <p>Loading businesses...</p>
            ) : businesses.length === 0 ? (
                <p>No saved businesses found.</p>
            ) : (
                <select
                    value={selectedBusiness}
                    onChange={(event) => {
                        const value = event.target.value;

                        setFinancialReports([]);
                        setCreditAssessments([]);
                        setSchemeAssessments([]);
                        setLoadedBusinessId("");

                        onBusinessSelect(
                            value ? Number(value) : null
                        );
                    }}
                >
                    <option value="">Select a business</option>

                    {businesses.map((business) => (
                        <option
                            key={business.id}
                            value={business.id}
                        >
                            {business.business_name}
                        </option>
                    ))}
                </select>
            )}
            
            {selectedBusiness && (
                <div className="history-records">

                    {(loading || (loadedBusinessId !== selectedBusiness && !error)) && (
                        <p>Loading business history...</p>
                    )}

                    {!loading && loadedBusinessId === selectedBusiness && !error && (
                        <>
                            <h3>Financial Reports</h3>

                            {financialReports.length === 0 ? (
                                <p>No financial reports found.</p>
                            ) : (
                                financialReports.map((item) => {
                                    const report = item.report_data;
                                    const cash = report?.cash_position || {};
                                    const profit = report?.profitability || {};

                                    return (
                                        <div
                                            key={item.id}
                                            id={`financial-report-${item.id}`}
                                            className="monthly-card"
                                        >
                                            <h4>Financial Report #{item.id}</h4>

                                            <p>
                                                Transactions: {item.transaction_count}
                                            </p>

                                            <p>
                                                Saved: {new Date(item.created_at).toLocaleString()}
                                            </p>

                                            <div className="monthly-list">
                                                <div className="month-info">
                                                    <strong>Opening Balance</strong>
                                                    <span>{formatCurrency(cash.opening_balance)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Total Inflows</strong>
                                                    <span>{formatCurrency(cash.total_inflows)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Total Outflows</strong>
                                                    <span>{formatCurrency(cash.total_outflows)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Closing Balance</strong>
                                                    <span>{formatCurrency(cash.closing_balance)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Sales Revenue</strong>
                                                    <span>{formatCurrency(profit.sales_revenue)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Gross Profit</strong>
                                                    <span>{formatCurrency(profit.gross_profit)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Operating Profit</strong>
                                                    <span>{formatCurrency(profit.operating_profit)}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Estimated Net Profit</strong>
                                                    <span>{formatCurrency(profit.estimated_net_profit)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}


                            <h3>Credit Assessments</h3>

                            {creditAssessments.length === 0 ? (
                                <p>No credit assessments found.</p>
                            ) : (
                                creditAssessments.map((item) => {
                                    const assessment = item.assessment_data || {};

                                    const existingDebt = assessment.existing_debt || {};
                                    const proposedLoan = assessment.proposed_loan || {};
                                    const repayment = assessment.repayment_capacity || {};

                                    return (
                                        <div
                                            key={item.id}
                                            id={`credit-assessment-${item.id}`}
                                            className="monthly-card"
                                        >
                                            <h4>Credit Assessment #{item.id}</h4>

                                            <p>
                                                Saved: {new Date(item.created_at).toLocaleString()}
                                            </p>

                                            <div className="monthly-list">

                                                <div className="month-info">
                                                    <strong>Months Covered</strong>
                                                    <span>{assessment.months_covered ?? "N/A"}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Average Monthly CFADS</strong>
                                                    <span>
                                                        {formatCurrency(assessment.average_monthly_cfads)}
                                                    </span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Existing Loan Balance</strong>
                                                    <span>
                                                        {formatCurrency(existingDebt.outstanding_balance)}
                                                    </span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Existing Monthly Debt Service</strong>
                                                    <span>
                                                        {formatCurrency(existingDebt.monthly_debt_service)}
                                                    </span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Existing DSCR</strong>
                                                    <span>{existingDebt.dscr ?? "N/A"}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Proposed Loan Amount</strong>
                                                    <span>
                                                        {formatCurrency(proposedLoan.loan_amount)}
                                                    </span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Estimated Monthly EMI</strong>
                                                    <span>
                                                        {formatCurrency(proposedLoan.estimated_monthly_emi)}
                                                    </span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Projected DSCR</strong>
                                                    <span>{repayment.projected_dscr ?? "N/A"}</span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>Additional Monthly Repayment Headroom</strong>
                                                    <span>
                                                        {formatCurrency(
                                                            repayment.estimated_additional_monthly_headroom
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="month-info">
                                                    <strong>EMI Within Repayment Headroom</strong>
                                                    <span>
                                                        {repayment.proposed_emi_within_headroom === true
                                                            ? "Yes"
                                                            : repayment.proposed_emi_within_headroom === false
                                                            ? "No"
                                                            : "N/A"}
                                                    </span>
                                                </div>

                                            </div>

                                            {assessment.risk_flags?.length > 0 && (
                                                <div>
                                                    <h4>Risk Indicators</h4>
                                                    <ul>
                                                        {assessment.risk_flags.map((flag, index) => (
                                                            <li key={index}>{flag}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {assessment.assessment_note && (
                                                <p>{assessment.assessment_note}</p>
                                            )}
                                        </div>
                                    );
                                })
                            )}

                            <h3>Scheme Assessments</h3>

                            {schemeAssessments.length === 0 ? (
                                <p>No scheme assessments found.</p>
                            ) : (
                                schemeAssessments.map((item) => (
                                    <div key={item.id} className="monthly-card">
                                        <h4>{item.scheme_name} Assessment</h4>
                                        <p>
                                            Saved: {item.created_at
                                                ? new Date(item.created_at).toLocaleString()
                                                : "Date unavailable"}
                                        </p>
                                        <p><strong>Question:</strong> {item.question}</p>
                                        <SchemeResponse
                                            answer={item.answer}
                                            sources={item.sources}
                                            eligibilityAssessment={item.assessment_data}
                                        />
                                    </div>
                                ))
                            )}

                        </>
                    )}

                </div>
            )}
        </section>
    );
}

export default HistoryDashboard;
