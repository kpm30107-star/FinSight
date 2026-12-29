import "./CreditworthinessDashboard.css";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
});

function formatCurrency(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? currencyFormatter.format(value)
        : "Not available";
}

function formatDscr(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? `${value.toFixed(2)}×`
        : "Not calculated";
}

function classifyRiskFlag(flag) {
    const normalized = flag.toLowerCase();

    if (normalized.includes("no major repayment warning")) {
        return "healthy";
    }

    if (
        normalized.includes("fewer than") ||
        normalized.includes("not provided") ||
        normalized.includes("no monthly repayment details") ||
        normalized.includes("missing information")
    ) {
        return "missing";
    }

    return "warning";
}

function RiskFlag({ flag }) {
    const category = classifyRiskFlag(flag);
    const labels = {
        healthy: "Healthy indicator",
        warning: "Warning",
        missing: "Missing information",
    };

    return (
        <li className={`credit-risk-item ${category}`}>
            <span className="credit-risk-badge">
                <span aria-hidden="true" />
                {labels[category]}
            </span>
            <p>{flag}</p>
        </li>
    );
}

function DscrGauge({ label, value, target }) {
    const validValue = typeof value === "number" && Number.isFinite(value);
    const validTarget = typeof target === "number" && Number.isFinite(target) && target > 0;
    const scaleMax = validTarget ? target * 2 : 2.5;
    const fillPercent = validValue
        ? Math.min(Math.max(value, 0), scaleMax) / scaleMax * 100
        : 0;
    const targetPercent = validTarget ? target / scaleMax * 100 : null;

    return (
        <div className="credit-dscr-gauge">
            <div className="credit-dscr-gauge-heading">
                <span>{label}</span>
                <strong>{formatDscr(value)}</strong>
            </div>
            <div
                className="credit-dscr-track"
                role="meter"
                aria-label={`${label} ratio`}
                aria-valuemin="0"
                aria-valuemax={scaleMax}
                aria-valuenow={
                    validValue ? Math.min(Math.max(value, 0), scaleMax) : 0
                }
                aria-valuetext={formatDscr(value)}
            >
                <span
                    className="credit-dscr-fill"
                    style={{ width: `${fillPercent}%` }}
                />
                {targetPercent !== null && (
                    <span
                        className="credit-dscr-target"
                        style={{ left: `${targetPercent}%` }}
                        aria-hidden="true"
                    />
                )}
            </div>
            <div className="credit-dscr-scale">
                <span>0×</span>
                {validTarget && <span>Reference {target.toFixed(2)}×</span>}
                <span>{scaleMax.toFixed(2)}×</span>
            </div>
        </div>
    );
}

function MetricCard({ label, value, detail, icon }) {
    return (
        <article className="credit-metric-card">
            <span className="credit-metric-icon" aria-hidden="true">{icon}</span>
            <p>{label}</p>
            <strong>{value}</strong>
            <span className="credit-metric-detail">{detail}</span>
        </article>
    );
}

function CreditworthinessDashboard({ credit }) {
    const existingDebt = credit.existing_debt || {};
    const proposedLoan = credit.proposed_loan || {};
    const repayment = credit.repayment_capacity || {};
    const flags = Array.isArray(credit.risk_flags)
        ? credit.risk_flags.filter((flag) => typeof flag === "string")
        : [];
    const healthyCount = flags.filter(
        (flag) => classifyRiskFlag(flag) === "healthy"
    ).length;
    const warningCount = flags.filter(
        (flag) => classifyRiskFlag(flag) === "warning"
    ).length;
    const missingCount = flags.filter(
        (flag) => classifyRiskFlag(flag) === "missing"
    ).length;

    return (
        <div className="credit-dashboard">
            <header className="credit-dashboard-header">
                <div>
                    <p className="eyebrow">INDICATIVE ASSESSMENT</p>
                    <h2>Creditworthiness dashboard</h2>
                    <p>
                        Repayment capacity based on the submitted transactions and
                        loan details.
                    </p>
                </div>
                <span className="credit-indicative-badge">
                    Indicative only
                </span>
            </header>

            <div className="credit-disclaimer-banner" role="note">
                <span aria-hidden="true">i</span>
                <p>
                    This is an indicative creditworthiness assessment, not a loan
                    approval or rejection. A lender may use different criteria.
                </p>
            </div>

            <div className="credit-metric-grid">
                <MetricCard
                    label="Existing DSCR"
                    value={formatDscr(existingDebt.dscr)}
                    detail="Average monthly CFADS ÷ existing monthly debt service"
                    icon="↻"
                />
                <MetricCard
                    label="Projected DSCR"
                    value={formatDscr(repayment.projected_dscr)}
                    detail="Includes existing debt service and the proposed EMI"
                    icon="↗"
                />
                <MetricCard
                    label="Proposed loan amount"
                    value={formatCurrency(proposedLoan.loan_amount)}
                    detail={`${proposedLoan.tenure_months ?? "—"} month tenure`}
                    icon="₹"
                />
                <MetricCard
                    label="Estimated monthly EMI"
                    value={formatCurrency(proposedLoan.estimated_monthly_emi)}
                    detail={`Backend estimate at ${proposedLoan.annual_interest_rate ?? "—"}% for ${proposedLoan.tenure_months ?? "—"} months`}
                    icon="▤"
                />
                <MetricCard
                    label="Maximum monthly debt service"
                    value={formatCurrency(repayment.maximum_monthly_debt_service)}
                    detail={`At ${formatDscr(repayment.target_dscr)} target DSCR`}
                    icon="⌁"
                />
                <MetricCard
                    label="Repayment headroom"
                    value={formatCurrency(
                        repayment.estimated_additional_monthly_headroom
                    )}
                    detail="Maximum monthly debt service less existing monthly debt service"
                    icon="＋"
                />
                <MetricCard
                    label="Average monthly CFADS"
                    value={formatCurrency(credit.average_monthly_cfads)}
                    detail={`Total for period: ${formatCurrency(credit.cash_available_for_debt_service)}`}
                    icon="◉"
                />
            </div>

            <div className="credit-dashboard-grid">
                <section className="credit-panel">
                    <div className="credit-panel-heading">
                        <div>
                            <p className="eyebrow">COVERAGE RATIOS</p>
                            <h3>DSCR indicators</h3>
                        </div>
                        <span className="credit-reference-key">
                            <span aria-hidden="true" />
                            Indicative target
                        </span>
                    </div>
                    <DscrGauge
                        label="Existing DSCR"
                        value={existingDebt.dscr}
                        target={repayment.target_dscr}
                    />
                    <DscrGauge
                        label="Projected DSCR"
                        value={repayment.projected_dscr}
                        target={repayment.target_dscr}
                    />
                    <div className="credit-dscr-explanation">
                        <strong>What does DSCR mean?</strong>
                        <p>
                            DSCR is average monthly cash available for debt service
                            (CFADS) divided by monthly debt payments. Existing DSCR uses
                            only current payments; projected DSCR includes the proposed
                            EMI. Above 1.00× means the modeled cash covers payments,
                            while below 1.00× means it falls short. The target is an
                            indicative planning reference, not a lending decision.
                        </p>
                    </div>
                </section>

                <section className="credit-panel credit-obligations-panel">
                    <div className="credit-panel-heading">
                        <div>
                            <p className="eyebrow">MONTHLY CASH COMMITMENTS</p>
                            <h3>Existing vs proposed debt obligations</h3>
                        </div>
                    </div>
                    <div className="credit-obligation-grid">
                        <div>
                            <span>Existing monthly debt service</span>
                            <strong>{formatCurrency(existingDebt.monthly_debt_service)}</strong>
                            <p>
                                Principal {formatCurrency(existingDebt.monthly_principal)} +
                                interest {formatCurrency(existingDebt.monthly_interest)}.
                            </p>
                        </div>
                        <div>
                            <span>Proposed monthly EMI</span>
                            <strong>{formatCurrency(proposedLoan.estimated_monthly_emi)}</strong>
                            <p>Estimated instalment for the proposed loan.</p>
                        </div>
                        <div>
                            <span>Combined modeled monthly debt service</span>
                            <strong>{formatCurrency(repayment.projected_total_monthly_debt_service)}</strong>
                            <p>Existing monthly debt service plus proposed EMI.</p>
                        </div>
                        <div>
                            <span>Additional monthly repayment headroom</span>
                            <strong>{formatCurrency(repayment.estimated_additional_monthly_headroom)}</strong>
                            <p>
                                Proposed EMI{" "}
                                {repayment.proposed_emi_within_headroom === true
                                    ? "is within"
                                    : repayment.proposed_emi_within_headroom === false
                                        ? "exceeds"
                                        : "could not be compared with"}{" "}
                                the backend-estimated headroom.
                            </p>
                        </div>
                    </div>
                    <p className="credit-obligation-note">
                        Headroom is the backend’s additional monthly capacity at its
                        target DSCR after existing payments. It is not a lender offer
                        or a guarantee of affordability.
                    </p>
                </section>

                <section className="credit-panel credit-risk-panel">
                    <div className="credit-panel-heading">
                        <div>
                            <p className="eyebrow">ASSESSMENT SIGNALS</p>
                            <h3>Credit Risk Insights</h3>
                        </div>
                    </div>
                    <div className="credit-risk-counts" aria-label="Risk insight counts">
                        <span className="healthy-count">{healthyCount} healthy</span>
                        <span className="warning-count">{warningCount} warnings</span>
                        <span className="missing-count">{missingCount} information gaps</span>
                    </div>
                    {flags.length ? (
                        <ul className="credit-risk-list">
                            {flags.map((flag, index) => (
                                <RiskFlag key={`${flag}-${index}`} flag={flag} />
                            ))}
                        </ul>
                    ) : (
                        <p className="credit-risk-empty">
                            No risk flags were returned by the assessment.
                        </p>
                    )}
                </section>
            </div>

            <p className="credit-assessment-note">
                {credit.assessment_note ||
                    "This assessment is indicative and based only on the information supplied."}
            </p>
        </div>
    );
}

export default CreditworthinessDashboard;
