import { useEffect, useRef } from "react";
import { SchemeResponse } from "./SchemeResponse";
import "./SchemeAssistant.css";

const suggestedQuestions = [
    "What government schemes are available for my business?",
    "What are the PMEGP eligibility requirements?",
    "Can my existing business apply for government assistance?",
    "What documents are required?",
    "What information is missing from my eligibility assessment?",
];

function SchemeAssistant({
    messages,
    question,
    loading,
    error,
    onQuestionChange,
    onSubmit,
    onSuggestedQuestion,
}) {
    const endOfMessagesRef = useRef(null);

    useEffect(() => {
        endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading]);

    return (
        <section
            className="scheme-chat"
            id="scheme-assistant"
            aria-labelledby="scheme-chat-title"
        >
            <header className="scheme-chat-header">
                <div className="scheme-chat-avatar" aria-hidden="true">AI</div>
                <div>
                    <p className="scheme-chat-eyebrow">GROUNDED IN SCHEME DOCUMENTS</p>
                    <h3 id="scheme-chat-title">AI Scheme Assistant</h3>
                    <p>
                        Ask about government schemes. Answers are based on retrieved
                        documents, with source references shown below.
                    </p>
                </div>
                <span className="scheme-chat-online">
                    <span aria-hidden="true" />
                    Document search
                </span>
            </header>

            <div className="scheme-chat-transcript" aria-live="polite">
                {!messages.length && (
                    <div className="scheme-chat-welcome">
                        <span className="scheme-welcome-icon" aria-hidden="true">✦</span>
                        <strong>What would you like to know?</strong>
                        <p>
                            Choose a suggested question or ask about a scheme. If the
                            retrieved documents do not support an answer, the assistant
                            should say so.
                        </p>
                    </div>
                )}

                {messages.map((message) => (
                    <article className="scheme-chat-turn" key={message.id}>
                        <div className="scheme-user-bubble">
                            <span className="scheme-speaker">You</span>
                            <p>{message.question}</p>
                        </div>

                        {(message.loading || message.error || message.result) && (
                            <div className="scheme-assistant-message">
                                <div className="scheme-assistant-message-label">
                                    <span className="scheme-small-avatar" aria-hidden="true">AI</span>
                                    <strong>FinSight assistant</strong>
                                    {message.loading && <span className="scheme-thinking-label">Searching documents and preparing an answer…</span>}
                                </div>

                                {message.loading && (
                                    <div className="scheme-typing-indicator" role="status" aria-label="Waiting for response">
                                        <span />
                                        <span />
                                        <span />
                                    </div>
                                )}

                                {message.error && (
                                    <p className="scheme-chat-error" role="alert">
                                        {message.error}
                                    </p>
                                )}

                                {message.result && (
                                    <SchemeResponse
                                        answer={message.result.answer}
                                        sources={message.result.sources}
                                        eligibilityAssessment={
                                            message.result.eligibility_assessment
                                        }
                                    />
                                )}
                            </div>
                        )}
                    </article>
                ))}
                <div ref={endOfMessagesRef} />
            </div>

            <div className="scheme-suggestions">
                <p>Suggested questions</p>
                <div>
                    {suggestedQuestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            disabled={loading}
                            onClick={() => onSuggestedQuestion(suggestion)}
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>
            </div>

            <form className="scheme-chat-form" onSubmit={onSubmit}>
                <label className="scheme-chat-input-wrap">
                    <span className="sr-only">Ask a question about government schemes</span>
                    <textarea
                        value={question}
                        onChange={(event) => onQuestionChange(event.target.value)}
                        placeholder="Ask a question about government schemes…"
                        rows={2}
                        maxLength={1000}
                        disabled={loading}
                    />
                </label>
                <button type="submit" disabled={loading || !question.trim()}>
                    {loading ? (
                        <>
                            <span className="scheme-send-spinner" aria-hidden="true" />
                            Searching
                        </>
                    ) : (
                        <>
                            Send
                            <span aria-hidden="true">↑</span>
                        </>
                    )}
                </button>
            </form>

            {error && <p className="scheme-chat-form-error" role="alert">{error}</p>}
            <p className="scheme-chat-disclaimer">
                Scheme information is not official eligibility confirmation. Verify
                requirements against the cited source documents.
            </p>
        </section>
    );
}

export default SchemeAssistant;
