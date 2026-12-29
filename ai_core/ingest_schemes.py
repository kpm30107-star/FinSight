
from pathlib import Path
import shutil

from dotenv import load_dotenv
from pypdf import PdfReader

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma


# Load API key from the root .env file
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

KNOWLEDGE_BASE_DIR = BASE_DIR / "knowledge_base"
VECTOR_DB_DIR = BASE_DIR / "vector_db"


def load_pdf_documents():

    documents = []

    # Find all PDFs inside knowledge_base
    pdf_files = list(KNOWLEDGE_BASE_DIR.glob("*.pdf"))

    if not pdf_files:
        raise FileNotFoundError(
            "No PDF files found inside the knowledge_base folder."
        )

    for pdf_file in pdf_files:

        print(f"Reading: {pdf_file.name}")

        reader = PdfReader(str(pdf_file))

        for page_number, page in enumerate(reader.pages, start=1):

            text = page.extract_text() or ""

            if text.strip():

                document = Document(
                    page_content=text,
                    metadata={
                        "source": pdf_file.name,
                        "page": page_number
                    }
                )

                documents.append(document)

    if not documents:
        raise ValueError(
            "No readable text found in the PDFs. "
            "They may be scanned documents requiring OCR."
        )

    return documents


def create_vector_database():

    print("\nLoading PDF documents...")

    documents = load_pdf_documents()

    print(f"Successfully loaded {len(documents)} pages.")

    # Divide long text into smaller chunks
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150
    )

    chunks = splitter.split_documents(documents)

    print(f"Created {len(chunks)} text chunks.")

    # Convert text into Gemini embeddings
    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001"
    )

    # Remove the old generated database before rebuilding
    if VECTOR_DB_DIR.exists():
        shutil.rmtree(VECTOR_DB_DIR)

    print("\nCreating Chroma vector database...")

    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name="msme_schemes",
        persist_directory=str(VECTOR_DB_DIR)
    )

    print("\nVector database created successfully!")


if __name__ == "__main__":
    create_vector_database()
