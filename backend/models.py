from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(50), nullable=False, index=True)
    question_text = Column(Text, nullable=False)
    order_num = Column(Integer, nullable=False)
    is_reverse = Column(Integer, default=0)  # 0=false, 1=true


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    openid = Column(String(100), unique=True, nullable=False, index=True)
    nickname = Column(String(100), nullable=False)
    avatar_url = Column(String(500), nullable=False)
    phone = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    assessments = relationship("Assessment", back_populates="user")


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    total_score = Column(Float, nullable=False)
    anxiety_score = Column(Float, nullable=False)
    social_score = Column(Float, nullable=False)
    burnout_score = Column(Float, nullable=False)
    family_score = Column(Float, nullable=False)
    efficacy_score = Column(Float, nullable=False)
    level = Column(String(20), nullable=False)  # 'low'/'medium'/'high'
    answers = Column(Text, nullable=False)  # JSON格式存储答案
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="assessments")


class Resource(Base):
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False, index=True)
    content = Column(Text, nullable=False)
    summary = Column(String(500), nullable=False)
    cover_url = Column(String(500), nullable=True)
    tags = Column(Text, nullable=False)  # JSON格式
    view_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
