
from pathlib import Path
import re
from collections import Counter

from dotenv import load_dotenv
from pypdf import PdfReader

from langchain_chroma import Chroma
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from ai_core.ollama_client import llm
from ai_core.eligibility_engine import check_pmegp_eligibility

# Load environment variables
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

VECTOR_DB_DIR = BASE_DIR / "vector_db"


def _load_local_pdf_chunks():
    knowledge_dir = BASE_DIR / "knowledge_base"
    chunks = []

    for pdf_file in sorted(knowledge_dir.glob("*.pdf")):
        try:
            reader = PdfReader(str(pdf_file))
        except Exception:
            continue

        for page_number, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()

            if not text:
                continue

            paragraphs = [
                part.strip()
                for part in re.split(r"\n\s*\n", text)
                if part.strip()
            ]

            for chunk_index, chunk in enumerate(paragraphs or [text]):
                chunks.append({
                    "text": chunk,
                    "metadata": {
                        "source": pdf_file.name,
                        "page": page_number,
                        "chunk": chunk_index,
                    },
                })

    return chunks


def _local_retrieve(question, k=4):
    chunks = _load_local_pdf_chunks()

    if not chunks:
        return []

    stop_words = {
        "the", "a", "an", "and", "or", "for", "of", "to", "in", "on",
        "is", "are", "can", "what", "which", "how", "please", "about",
    }

    query_terms = [
        term
        for term in re.findall(r"\b[\w'-]+\b", question.lower())
        if len(term) > 2 and term not in stop_words
    ]

    query_counts = Counter(query_terms)

    ranked = []

    for chunk in chunks:
        text = chunk["text"].lower()
        chunk_counts = Counter(re.findall(r"\b[\w'-]+\b", text))

        score = 0.0

        for term, query_count in query_counts.items():
            score += chunk_counts.get(term, 0) * (1 + query_count)

        if score > 0:
            ranked.append((score, chunk))

    ranked.sort(key=lambda item: item[0], reverse=True)

    return [
        chunk
        for _, chunk in ranked[:k]
    ]


def get_vector_store():

    if not VECTOR_DB_DIR.exists():
        raise FileNotFoundError(
            "Vector database not found. "
            "Run ingest_schemes.py first."
        )

    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001"
    )

    vector_store = Chroma(
        collection_name="msme_schemes",
        embedding_function=embeddings,
        persist_directory=str(VECTOR_DB_DIR)
    )

    return vector_store


# Build a retrieval query using the business profile
def build_retrieval_query(question, business_profile=None):

    if not business_profile:
        return question

    profile_details = [
        f"Business type: {business_profile.get('business_type', 'Not provided')}",
        f"Business stage: {business_profile.get('business_stage', 'Not provided')}",
        f"State: {business_profile.get('state', 'Not provided')}",
        f"Annual turnover: {business_profile.get('annual_turnover', 'Not provided')}",
        f"Proposed project cost: {business_profile.get('project_cost', 'Not provided')}",
        f"Udyam registration: {business_profile.get('udyam_registered', 'Not provided')}",
    ]

    retrieval_query = (
        question
        + "\nBusiness details relevant to this question:\n"
        + "\n".join(profile_details)
        + "\nFind scheme eligibility conditions, financial limits, "
          "subsidies, benefits and applicable requirements."
    )

    return retrieval_query


# Instructions for Gemini
prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
        You are FinSight's MSME scheme research assistant.

        Your job is to explain government MSME schemes and compare
        their documented requirements with the user's business profile.

        Follow these rules carefully:

        1. Use only information supported by the retrieved documents.
        2. Never invent eligibility requirements, financial limits,
           subsidies, benefits or scheme conditions.
        3. Explain scheme conditions in simple language.
        4. Compare the user's business details with the requirements
           explicitly stated in the retrieved documents.
        5. Separate requirements into:
           - Requirements that appear to be satisfied.
           - Requirements that appear not to be satisfied.
           - Requirements that cannot be checked because information
             is missing.
        6. Never assume missing business information.
        7. If the documents do not contain enough information,
           clearly say so.
        8. Never guarantee loan approval or scheme eligibility.
        9. Distinguish between possible eligibility and confirmed eligibility.
        10. Do not treat business profitability as proof of scheme eligibility.
        11. Cite retrieved evidence in the answer using its [numbered] reference.
            The separate source list displays document names and page numbers,
            so do not repeat those filenames or add a separate Sources section.
        12. If documents contain conflicting information, explain the conflict.
        13. If the user has not provided a business profile, give general
            scheme information instead of attempting a personal assessment.

        Use this response structure when a business profile is provided:

        1. Relevant scheme information
        2. Requirements found in the documents
        3. Business profile comparison
        4. Missing information
        5. Overall assessment
        The overall assessment must be indicative, not a formal eligibility
        decision.
        """
    ),
    (
        "human",
        """
        Business information:
        {business_profile}

        Python-based eligibility assessment:
        {eligibility_assessment}

        User question:
        {question}

        Retrieved document information:
        {context}

        Use the Python assessment as the structured preliminary eligibility
        check. Use the retrieved documents to explain and support the
        requirements.

        If the Python assessment says information is missing, explain
        what information the user needs to provide.

        Do not override Python's checks with unsupported assumptions.
        If the retrieved documents appear to conflict with the encoded
        rules, explain the conflict instead of hiding it.

        Include source references such as [1], [2], etc.
        """
    )
])


def answer_scheme_question(question, business_profile=None):

    business_profile = business_profile or {}

    # 1. Build a retrieval query using the business profile
    retrieval_query = build_retrieval_query(
        question,
        business_profile
    )

    retrieved_documents = []

    # 2. Try semantic retrieval using Chroma
    try:
        vector_store = get_vector_store()

        retriever = vector_store.as_retriever(
            search_kwargs={"k": 4}
        )

        retrieved_documents = retriever.invoke(retrieval_query)

    except Exception as error:
        print(f"Chroma retrieval failed: {error}")

        retrieved_documents = _local_retrieve(
            retrieval_query
        )

    # 3. Use local retrieval if Chroma returns no results
    if not retrieved_documents:
        retrieved_documents = _local_retrieve(
            retrieval_query
        )

    if not retrieved_documents:
        return {
            "answer": "No relevant information was found in the available documents.",
            "sources": [],
            "eligibility_assessment": None
        }

    # 4. Prepare document context and source references
    context_parts = []
    sources = []

    for index, document in enumerate(
        retrieved_documents,
        start=1
    ):

        if isinstance(document, dict):
            text = document["text"]
            metadata = document["metadata"]
        else:
            text = document.page_content
            metadata = document.metadata

        source = metadata.get("source", "Unknown")
        page = metadata.get("page", "Unknown")

        context_parts.append(
            f"""
            [{index}]
            Document: {source}
            Page: {page}
            Content: {text}
            """
        )

        sources.append({
            "reference": index,
            "document": source,
            "page": page
        })

    context = "\n\n".join(context_parts)

    # 5. Run Python eligibility checks for PMEGP
    eligibility_assessment = None

    if "pmegp" in question.lower():
        eligibility_assessment = check_pmegp_eligibility(
            business_profile
        )

    # 6. Ask Gemini to explain the results
    chain = prompt | llm | StrOutputParser()

    answer = chain.invoke({
        "business_profile": str(business_profile),
        "eligibility_assessment": str(
            eligibility_assessment or
            "No structured PMEGP eligibility assessment was performed."
        ),
        "question": question,
        "context": context
    })

    # 7. Return the complete result
    return {
        "answer": answer,
        "sources": sources,
        "eligibility_assessment": eligibility_assessment
    }



if __name__ == "__main__":

    print("Welcome to FinSight Scheme Assistant!")

    question = input("\nAsk a question about MSME schemes: ")

    result = answer_scheme_question(question)

    print("\nFinSight's Answer:\n")
    print(result["answer"])

    print("\nRetrieved Sources:\n")

    for source in result["sources"]:
        print(source)
