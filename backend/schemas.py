from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ==================== Auth ====================

class LoginRequest(BaseModel):
    code: str


class UserInfo(BaseModel):
    id: int
    openid: str
    nickname: str
    avatar_url: str
    phone: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    token: str
    user: UserInfo


# ==================== Questions ====================

class QuestionOut(BaseModel):
    id: int
    category: str
    question_text: str
    order_num: int
    is_reverse: int

    class Config:
        from_attributes = True


class QuestionCreate(BaseModel):
    category: str
    question_text: str
    order_num: int
    is_reverse: int = 0


class QuestionUpdate(BaseModel):
    category: Optional[str] = None
    question_text: Optional[str] = None
    order_num: Optional[int] = None
    is_reverse: Optional[int] = None


# ==================== Assessment ====================

class AnswerItem(BaseModel):
    question_id: int
    score: int = Field(ge=1, le=5)


class AssessmentSubmitRequest(BaseModel):
    answers: List[AnswerItem]


class DimensionInterpretation(BaseModel):
    name: str
    score: float
    interpretation: str


class AssessmentResult(BaseModel):
    total_score: float
    anxiety_score: float
    social_score: float
    burnout_score: float
    family_score: float
    efficacy_score: float
    level: str
    interpretation: str
    dimension_details: List[DimensionInterpretation]
    recommendations: List[int]  # resource IDs


class AssessmentHistoryItem(BaseModel):
    id: int
    total_score: float
    level: str
    created_at: datetime

    class Config:
        from_attributes = True


class AssessmentDetail(BaseModel):
    id: int
    user_id: int
    total_score: float
    anxiety_score: float
    social_score: float
    burnout_score: float
    family_score: float
    efficacy_score: float
    level: str
    answers: str
    created_at: datetime

    class Config:
        from_attributes = True


# ==================== Resources ====================

class ResourceOut(BaseModel):
    id: int
    title: str
    category: str
    summary: str
    cover_url: Optional[str] = None
    tags: str
    view_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class ResourceDetail(BaseModel):
    id: int
    title: str
    category: str
    content: str
    summary: str
    cover_url: Optional[str] = None
    tags: str
    view_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class ResourceCreate(BaseModel):
    title: str
    category: str
    content: str
    summary: str
    cover_url: Optional[str] = None
    tags: str  # JSON string
    view_count: int = 0


class ResourceUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    summary: Optional[str] = None
    cover_url: Optional[str] = None
    tags: Optional[str] = None
    view_count: Optional[int] = None


# ==================== Admin ====================

class AdminUserItem(BaseModel):
    id: int
    openid: str
    nickname: str
    avatar_url: str
    phone: Optional[str] = None
    created_at: datetime
    assessment_count: int = 0

    class Config:
        from_attributes = True


class AdminStats(BaseModel):
    total_users: int
    total_assessments: int
    avg_anxiety: float
    avg_social: float
    avg_burnout: float
    avg_family: float
    avg_efficacy: float
    level_distribution: dict
