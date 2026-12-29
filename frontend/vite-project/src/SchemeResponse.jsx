import ReactMarkdown from "react-markdown";

const eligibilityGroups = [
    { key: "met", title: "Requirements met", statuses: ["met"] },
    { key: "not-met", title: "Requirements not met", statuses: ["not_met"] },
    {
        key: "pending",
        title: "Pending information or steps",
        statuses: ["needs_information", "pending"],
    },
];

const overallStatusLabels = {
    requirements_not_met: "Requirements not met",
    insufficient_information: "Insufficient information",
    potentially_eligible_pending_requirements: "Pending requirements",
    preliminary_requirements_met: "Preliminary requirements met",
};

function formatStatus(status) {
    return String(status || "unknown")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function EligibilityAssessment({ assessment }) {
    const checks = Array.isArray(assessment.checks) ? assessment.checks : [];
    const overallStatus =
        overallStatusLabels[assessment.overall_status] ||
        formatStatus(assessment.overall_status);

    return (
        <section
            className="scheme-eligibility-card"
            aria-label="Preliminary PMEGP eligibility assessment"
        >
            <header className="scheme-eligibility-header">
                <div>
                    <p className="scheme-chat-eyebrow">SEPARATE RULE-BASED CHECK</p>
                    <h4>PMEGP preliminary eligibility</h4>
                </div>
                <span
                    className={`scheme-overall-status ${assessment.overall_status || "unknown"}`}
                >
                    {overallStatus}
                </span>
            </header>

            <p className="scheme-eligibility-note">
                This preliminary comparison is separate from the AI-generated
                explanation. It is not official eligibility confirmation.
            </p>

            {checks.length ? (
                <div className="scheme-eligibility-groups">
                    {eligibilityGroups.map((group) => {
                        const groupChecks = checks.filter((check) =>
                            group.statuses.includes(check.status)
                        );

                        return (
                            <section
                                className="scheme-eligibility-group"
                                key={group.key}
                            >
                                <h5>
                                    {group.title}
                                    <span>{groupChecks.length}</span>
                                </h5>
                                {groupChecks.length ? (
                                    <ul>
                                        {groupChecks.map((check, index) => (
                                            <li
                                                className={`scheme-requirement ${check.status}`}
                                                key={`${check.requirement}-${index}`}
                                            >
                                                <div className="scheme-requirement-heading">
                                                    <strong>{check.requirement}</strong>
                                                    <span
                                                        className={`scheme-requirement-status ${check.status}`}
                                                    >
                                                        {check.status === "needs_information"
                                                            ? "Information needed"
                                                            : check.status === "pending"
                                                                ? "Pending step"
                                                                : formatStatus(check.status)}
                                                    </span>
                                                </div>
                                                <p>{check.explanation}</p>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="scheme-no-requirements">
                                        No requirements in this category.
                                    </p>
                                )}
                            </section>
                        );
                    })}
                </div>
            ) : (
                <p className="scheme-no-requirements">
                    No structured eligibility checks were returned.
                </p>
            )}

            {assessment.disclaimer && (
                <p className="scheme-eligibility-disclaimer">
                    {assessment.disclaimer}
                </p>
            )}
        </section>
    );
}

function answerWithoutSourceList(answer, sources) {
    let cleanedAnswer = String(answer || "")
        .replace(
            /\n(?:---\s*\n)?\s*(?:#{1,6}\s*)?(?:\d+[.)]\s*)?(?:sources|references)\s*\n[\s\S]*$/i,
            ""
        )
        .trim();

    const documentNames = [
        ...new Set(
            (Array.isArray(sources) ? sources : [])
                .map((source) => source.document || source.document_name)
                .filter(Boolean)
        ),
    ];

    documentNames.forEach((name) => {
        const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        cleanedAnswer = cleanedAnswer.replace(
            new RegExp(escapedName, "gi"),
            "the retrieved source"
        );
    });

    return cleanedAnswer;
}

export function SourceReferences({ sources }) {
    const references = Array.isArray(sources) ? sources : [];
    const hasSourceExcerpt = references.some(
        (source) => source.excerpt || source.text || source.content
    );
    const documents = references.reduce((groups, source, index) => {
        const document = source.document || source.document_name || "Source document";
        const key = document.toLowerCase();
        let group = groups.find((item) => item.key === key);

        if (!group) {
            group = { key, document, pages: [] };
            groups.push(group);
        }

        const page = source.page ?? source.page_number;
        const pageLabel =
            page !== undefined && page !== null && page !== "" && page !== "Unknown"
                ? `Page ${page}`
                : "Page not provided";
        let pageEntry = group.pages.find((item) => item.label === pageLabel);

        if (!pageEntry) {
            pageEntry = { label: pageLabel, references: [], excerpts: [] };
            group.pages.push(pageEntry);
        }
        pageEntry.references.push(source.reference ?? index + 1);

        const excerpt = source.excerpt || source.text || source.content;
        if (excerpt && !pageEntry.excerpts.includes(excerpt)) {
            pageEntry.excerpts.push(excerpt);
        }

        return groups;
    }, []);

    return (
        <section className="scheme-source-section" aria-label="Source references">
            <h4>Source references</h4>
            {documents.length ? (
                <>
                    <ul>
                        {documents.map((document) => (
                            <li key={document.key}>
                                <span className="scheme-source-reference">
                                    {document.pages.flatMap((page) =>
                                        page.references.map((reference) => `[${reference}]`)
                                    ).join(", ")}
                                </span>
                                <div>
                                    <strong>{document.document}</strong>
                                    {document.pages.map((page) => (
                                        <p key={`${document.key}-${page.label}`}>
                                            {page.label}
                                            {page.references.length
                                                ? ` · ${page.references.map((reference) => `[${reference}]`).join(", ")}`
                                                : ""}
                                            {page.excerpts.length
                                                ? ` — ${page.excerpts.join(" ")}`
                                                : ""}
                                        </p>
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ul>
                    {!hasSourceExcerpt && (
                        <p className="scheme-source-note">
                            The API returned document names and page metadata, but no
                            retrieved text excerpts.
                        </p>
                    )}
                </>
            ) : (
                <p className="scheme-source-empty">
                    No supporting document references were returned for this answer.
                </p>
            )}
        </section>
    );
}

export function SchemeResponse({ answer, sources, eligibilityAssessment }) {
    return (
        <>
            <div className="scheme-answer-markdown">
                <ReactMarkdown>{answerWithoutSourceList(answer, sources)}</ReactMarkdown>
            </div>
            <SourceReferences sources={sources} />
            {eligibilityAssessment && (
                <EligibilityAssessment assessment={eligibilityAssessment} />
            )}
        </>
    );
}
