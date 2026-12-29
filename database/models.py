from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    ForeignKey,
    JSON,
    Text
)
from sqlalchemy.orm import relationship

from database.db import Base

class Business(Base):

    __tablename__ = "businesses"

    id = Column(Integer, primary_key=True, index=True)

    business_name = Column(String(150), nullable=False)
    business_type = Column(String(50))
    business_stage = Column(String(50))
    state = Column(String(100))

    annual_turnover = Column(Float, default=0)
    project_cost = Column(Float, default=0)

    udyam_registered = Column(String(20))

    created_at = Column(DateTime, default=datetime.utcnow)

    financial_reports = relationship(
        "FinancialReport",
        back_populates="business",
        cascade="all, delete-orphan"
    )

    credit_assessments = relationship(
        "CreditAssessment",
        back_populates="business",
        cascade="all, delete-orphan"
    )

    scheme_assessments = relationship(
        "SchemeAssessment",
        back_populates="business",
        cascade="all, delete-orphan"
    )

class FinancialReport(Base):

    __tablename__ = "financial_reports"

    id = Column(Integer, primary_key=True, index=True)

    business_id = Column(
        Integer,
        ForeignKey("businesses.id"),
        nullable=False
    )

    transaction_count = Column(Integer)
    report_data = Column(JSON, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)

    business = relationship(
        "Business",
        back_populates="financial_reports"
    )

class CreditAssessment(Base):

    __tablename__ = "credit_assessments"

    id = Column(Integer, primary_key=True, index=True)

    business_id = Column(
        Integer,
        ForeignKey("businesses.id"),
        nullable=False
    )

    assessment_data = Column(JSON, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)

    business = relationship(
        "Business",
        back_populates="credit_assessments"
    )

class SchemeAssessment(Base):

    __tablename__ = "scheme_assessments"

    id = Column(Integer, primary_key=True, index=True)

    business_id = Column(
        Integer,
        ForeignKey("businesses.id"),
        nullable=False
    )

    scheme_name = Column(String(100))
    question = Column(Text)
    answer = Column(Text)

    assessment_data = Column(JSON)
    sources = Column(JSON)

    created_at = Column(DateTime, default=datetime.utcnow)

    business = relationship(
        "Business",
        back_populates="scheme_assessments"
    )