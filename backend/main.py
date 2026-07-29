import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import engine, get_db, Base
from models import User, Assessment, Resource, Question
from schemas import (
    LoginRequest,
    LoginResponse,
    UserInfo,
    QuestionOut,
    QuestionCreate,
    QuestionUpdate,
    AssessmentSubmitRequest,
    AssessmentResult,
    AssessmentHistoryItem,
    AssessmentDetail,
    DimensionInterpretation,
    ResourceOut,
    ResourceDetail,
    ResourceCreate,
    ResourceUpdate,
    AdminUserItem,
    AdminStats,
)
from auth import wechat_login, get_current_user
from seed_data import run_seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 启动时创建表并初始化种子数据
    Base.metadata.create_all(bind=engine)
    db = next(get_db())
    try:
        run_seed(db)
    finally:
        db.close()
    yield


app = FastAPI(title="心桥 API", description="青少年拒学厌学心理测评系统", version="1.0.0", lifespan=lifespan)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================== 公开接口 ====================

@app.post("/api/login", response_model=LoginResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    token, user = wechat_login(req.code, db)
    return LoginResponse(token=token, user=UserInfo.model_validate(user))


@app.get("/api/assess/questions", response_model=list[QuestionOut])
def get_questions(db: Session = Depends(get_db)):
    questions = (
        db.query(Question)
        .order_by(Question.category, Question.order_num)
        .all()
    )
    return questions


@app.get("/api/resources", response_model=list[ResourceOut])
def get_resources(
    category: str = Query(None, description="按category筛选"),
    db: Session = Depends(get_db),
):
    query = db.query(Resource)
    if category:
        query = query.filter(Resource.category == category)
    return query.order_by(Resource.created_at.desc()).all()


# ==================== 需要认证的接口 ====================

@app.get("/api/user/profile", response_model=UserInfo)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserInfo.model_validate(current_user)


@app.post("/api/assess/submit", response_model=AssessmentResult)
def submit_assessment(
    req: AssessmentSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # 获取所有题目
    all_questions = {q.id: q for q in db.query(Question).all()}

    # 按维度分组
    dimensions = {
        "anxiety": {"questions": [], "scores": []},
        "social": {"questions": [], "scores": []},
        "burnout": {"questions": [], "scores": []},
        "family": {"questions": [], "scores": []},
        "efficacy": {"questions": [], "scores": []},
    }

    for answer in req.answers:
        question = all_questions.get(answer.question_id)
        if not question:
            raise HTTPException(
                status_code=400,
                detail=f"题目ID {answer.question_id} 不存在",
            )

        score = answer.score
        if question.is_reverse:
            score = 6 - score  # 反向计分

        if question.category in dimensions:
            dimensions[question.category]["questions"].append(question)
            dimensions[question.category]["scores"].append(score)
        else:
            raise HTTPException(
                status_code=400,
                detail=f"未知的题目维度: {question.category}",
            )

    # 计算各维度平均分
    dimension_scores = {}
    dimension_names = {
        "anxiety": "焦虑恐惧",
        "social": "社交回避",
        "burnout": "学业倦怠",
        "family": "家庭因素",
        "efficacy": "自我效能",
    }

    for cat, data in dimensions.items():
        if data["scores"]:
            dimension_scores[cat] = round(sum(data["scores"]) / len(data["scores"]), 2)
        else:
            dimension_scores[cat] = 0.0

    # 总分 = 各维度平均
    valid_dims = [v for v in dimension_scores.values() if v > 0] or [0]
    total_score = round(sum(valid_dims) / len(valid_dims), 2)

    # 预警等级
    if total_score < 2.5:
        level = "low"
    elif total_score < 3.5:
        level = "medium"
    else:
        level = "high"

    # 找得分最高的2个维度
    sorted_dims = sorted(dimension_scores.items(), key=lambda x: x[1], reverse=True)
    top2_dims = sorted_dims[:2]

    # 生成维度解读
    dimension_interpretations = generate_dimension_interpretations(dimension_scores, dimension_names)

    # 生成总体解读
    interpretation = generate_overall_interpretation(level, total_score, top2_dims, dimension_names)

    # 推荐资源
    recommendations = get_recommendation_ids(top2_dims, db)

    # 保存评估记录
    answers_json = json.dumps(
        [{"question_id": a.question_id, "score": a.score} for a in req.answers],
        ensure_ascii=False,
    )

    assessment = Assessment(
        user_id=current_user.id,
        total_score=total_score,
        anxiety_score=dimension_scores["anxiety"],
        social_score=dimension_scores["social"],
        burnout_score=dimension_scores["burnout"],
        family_score=dimension_scores["family"],
        efficacy_score=dimension_scores["efficacy"],
        level=level,
        answers=answers_json,
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)

    return AssessmentResult(
        total_score=total_score,
        anxiety_score=dimension_scores["anxiety"],
        social_score=dimension_scores["social"],
        burnout_score=dimension_scores["burnout"],
        family_score=dimension_scores["family"],
        efficacy_score=dimension_scores["efficacy"],
        level=level,
        interpretation=interpretation,
        dimension_details=dimension_interpretations,
        recommendations=recommendations,
    )


@app.get("/api/assess/history", response_model=list[AssessmentHistoryItem])
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessments = (
        db.query(Assessment)
        .filter(Assessment.user_id == current_user.id)
        .order_by(Assessment.created_at.desc())
        .all()
    )
    return assessments


@app.get("/api/assess/detail/{assessment_id}", response_model=AssessmentDetail)
def get_assessment_detail(
    assessment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = (
        db.query(Assessment)
        .filter(
            Assessment.id == assessment_id,
            Assessment.user_id == current_user.id,
        )
        .first()
    )
    if not assessment:
        raise HTTPException(status_code=404, detail="评估记录不存在")
    return assessment


@app.get("/api/resources/{resource_id}", response_model=ResourceDetail)
def get_resource_detail(resource_id: int, db: Session = Depends(get_db)):
    resource = db.query(Resource).filter(Resource.id == resource_id).first()
    if not resource:
        raise HTTPException(status_code=404, detail="资源不存在")

    # 增加浏览量
    resource.view_count += 1
    db.commit()
    db.refresh(resource)
    return resource


# ==================== 管理后台接口 ====================

# --- Questions CRUD ---

@app.get("/admin/questions", response_model=list[QuestionOut])
def admin_list_questions(db: Session = Depends(get_db)):
    return db.query(Question).order_by(Question.category, Question.order_num).all()


@app.post("/admin/questions", response_model=QuestionOut)
def admin_create_question(q: QuestionCreate, db: Session = Depends(get_db)):
    question = Question(**q.model_dump())
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@app.put("/admin/questions/{question_id}", response_model=QuestionOut)
def admin_update_question(question_id: int, q: QuestionUpdate, db: Session = Depends(get_db)):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    update_data = q.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(question, key, value)

    db.commit()
    db.refresh(question)
    return question


@app.delete("/admin/questions/{question_id}")
def admin_delete_question(question_id: int, db: Session = Depends(get_db)):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")
    db.delete(question)
    db.commit()
    return {"message": "删除成功"}


# --- Users ---

@app.get("/admin/users", response_model=list[AdminUserItem])
def admin_list_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    result = []
    for user in users:
        assessment_count = (
            db.query(func.count(Assessment.id))
            .filter(Assessment.user_id == user.id)
            .scalar()
        )
        item = AdminUserItem(
            id=user.id,
            openid=user.openid,
            nickname=user.nickname,
            avatar_url=user.avatar_url,
            phone=user.phone,
            created_at=user.created_at,
            assessment_count=assessment_count,
        )
        result.append(item)
    return result


# --- Stats ---

@app.get("/admin/stats", response_model=AdminStats)
def admin_get_stats(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).scalar()
    total_assessments = db.query(func.count(Assessment.id)).scalar()

    # 各维度平均分
    avg_anxiety = db.query(func.avg(Assessment.anxiety_score)).scalar() or 0
    avg_social = db.query(func.avg(Assessment.social_score)).scalar() or 0
    avg_burnout = db.query(func.avg(Assessment.burnout_score)).scalar() or 0
    avg_family = db.query(func.avg(Assessment.family_score)).scalar() or 0
    avg_efficacy = db.query(func.avg(Assessment.efficacy_score)).scalar() or 0

    # 预警分布
    low_count = db.query(func.count(Assessment.id)).filter(Assessment.level == "low").scalar()
    medium_count = db.query(func.count(Assessment.id)).filter(Assessment.level == "medium").scalar()
    high_count = db.query(func.count(Assessment.id)).filter(Assessment.level == "high").scalar()

    return AdminStats(
        total_users=total_users,
        total_assessments=total_assessments,
        avg_anxiety=round(avg_anxiety, 2),
        avg_social=round(avg_social, 2),
        avg_burnout=round(avg_burnout, 2),
        avg_family=round(avg_family, 2),
        avg_efficacy=round(avg_efficacy, 2),
        level_distribution={
            "low": low_count,
            "medium": medium_count,
            "high": high_count,
        },
    )


# --- Resources CRUD ---

@app.get("/admin/resources", response_model=list[ResourceOut])
def admin_list_resources(db: Session = Depends(get_db)):
    return db.query(Resource).order_by(Resource.created_at.desc()).all()


@app.post("/admin/resources", response_model=ResourceOut)
def admin_create_resource(r: ResourceCreate, db: Session = Depends(get_db)):
    resource = Resource(**r.model_dump())
    db.add(resource)
    db.commit()
    db.refresh(resource)
    return resource


@app.put("/admin/resources/{resource_id}", response_model=ResourceOut)
def admin_update_resource(resource_id: int, r: ResourceUpdate, db: Session = Depends(get_db)):
    resource = db.query(Resource).filter(Resource.id == resource_id).first()
    if not resource:
        raise HTTPException(status_code=404, detail="资源不存在")

    update_data = r.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(resource, key, value)

    db.commit()
    db.refresh(resource)
    return resource


@app.delete("/admin/resources/{resource_id}")
def admin_delete_resource(resource_id: int, db: Session = Depends(get_db)):
    resource = db.query(Resource).filter(Resource.id == resource_id).first()
    if not resource:
        raise HTTPException(status_code=404, detail="资源不存在")
    db.delete(resource)
    db.commit()
    return {"message": "删除成功"}


# ==================== 辅助函数 ====================

def generate_dimension_interpretations(
    dimension_scores: dict, dimension_names: dict
) -> list[DimensionInterpretation]:
    """生成各维度解读"""
    interpretations = []
    dimension_advice = {
        "anxiety": {
            "high": "你的焦虑恐惧水平较高，上学前的紧张和身体不适正在影响你的日常生活。建议尝试腹式呼吸和渐进式肌肉放松等自助技巧，必要时寻求心理咨询师的帮助。",
            "medium": "你对学校有一定的焦虑情绪，这是比较常见的情况。建议学习一些放松技巧，建立上学前的准备仪式，帮助自己更好地应对。",
            "low": "你对学校的焦虑水平较低，能够较好地应对上学带来的压力。继续保持积极的心态。",
        },
        "social": {
            "high": "你在社交方面感到比较困难，难以融入集体或表达自己。建议从小范围的互动开始，寻找有共同兴趣的同学，逐步建立社交信心。",
            "medium": "你在社交方面有一些困扰，有时会感到不自在。可以尝试主动参与一些小组活动，练习倾听和表达技巧。",
            "low": "你在社交方面表现良好，能够较好地与同学和老师相处。保持这份自信和开放的态度。",
        },
        "burnout": {
            "high": "你正在经历比较明显的学习倦怠，对学习感到疲惫和无力。建议重新审视学习目标，尝试新的学习方法，同时注意休息和放松。",
            "medium": "你对学习有一些倦怠感，这可能是学习方式需要调整的信号。试着设定小目标，每完成一个给自己一些正向反馈。",
            "low": "你对学习保持着较好的动力和兴趣，能够积极应对学习中的挑战。继续保持这种状态。",
        },
        "family": {
            "high": "家庭因素给你的压力较大，你感觉不被理解或承受过高期待。建议尝试和父母沟通，表达自己的感受，也可以寻求老师或心理辅导员的帮助进行家庭沟通。",
            "medium": "家庭关系对你造成了一定的压力。可以尝试在合适的时机与父母坦诚交流，让他们了解你的真实感受。",
            "low": "家庭关系对你较为支持，你能在家中感到理解和尊重，这是很好的保护因素。",
        },
        "efficacy": {
            "high": "你的自我效能感较低，对自己缺乏信心，对未来感到迷茫。建议每天记录几件自己做成的小事，重新发现自己的优势和能力。",
            "medium": "你对自己有一些怀疑和担忧，但这并不代表你没有能力。尝试挑战消极的自我评价，用事实代替感觉。",
            "low": "你对自己有较好的信心，相信能够应对困难，这是非常宝贵的心理资源。注意：本维度得分越低越好（反向计分已处理）。",
        },
    }

    for cat, score in dimension_scores.items():
        if score >= 3.5:
            level = "high"
        elif score >= 2.5:
            level = "medium"
        else:
            level = "low"

        interpretations.append(
            DimensionInterpretation(
                name=dimension_names[cat],
                score=score,
                interpretation=dimension_advice[cat][level],
            )
        )

    return interpretations


def generate_overall_interpretation(
    level: str, total_score: float, top2_dims: list, dimension_names: dict
) -> str:
    """生成总体解读"""
    level_texts = {
        "low": "你的总体心理状态较为健康，目前在学校适应方面没有明显的困难。建议继续保持现有的积极应对方式，同时关注自身的情绪变化。如果未来出现持续的负面情绪或身体不适，及时寻求帮助。",
        "medium": "你在学校适应方面存在中等程度的困扰，部分维度的问题已经对生活产生了一定影响。建议针对得分较高的维度着重进行调整和改善，同时不要独自承受压力，可以尝试和信任的人分享你的感受。",
        "high": "你目前在多个维度上存在比较明显的困难，这些困扰可能已经严重影响了你的学习和生活。请不要忽视这些信号，建议尽快寻求学校心理老师或专业心理咨询师的帮助。同时，你也可以尝试本平台推荐的资源进行自我调适。",
    }

    dim_parts = []
    for cat, score in top2_dims:
        dim_parts.append(f"{dimension_names[cat]}（{score}分）")

    interpretation = level_texts[level]
    interpretation += f"\n\n你得分最高的两个维度是：{' 和 '.join(dim_parts)}。建议重点关注这两个方面的改善。"

    if level == "high":
        interpretation += "\n\n如果你感到难以承受，请不要独自面对。你可以拨打全国心理援助热线 400-161-9995，或联系学校心理辅导老师。寻求帮助是勇敢的表现。"

    return interpretation


def get_recommendation_ids(top2_dims: list, db: Session) -> list[int]:
    """根据得分最高的维度匹配资源"""
    # 维度到资源category的映射
    category_map = {
        "anxiety": "anxiety",
        "social": "social",
        "burnout": "burnout",
        "family": "family",
        "efficacy": "efficacy",
    }

    resource_ids = set()
    for cat, score in top2_dims:
        mapped_cat = category_map.get(cat)
        if mapped_cat:
            resource = (
                db.query(Resource)
                .filter(Resource.category == mapped_cat)
                .first()
            )
            if resource:
                resource_ids.add(resource.id)

    # 始终添加general类型的资源
    general_resources = (
        db.query(Resource)
        .filter(Resource.category == "general")
        .limit(2)
        .all()
    )
    for r in general_resources:
        resource_ids.add(r.id)

    return list(resource_ids)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
