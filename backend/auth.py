import uuid
from datetime import datetime, timedelta

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from database import get_db
from models import User

SECRET_KEY = "xin-qiao-secret-key-for-jwt-token-2024"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

bearer_scheme = HTTPBearer()


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    payload = decode_token(credentials.credentials)
    user_id: int = payload.get("user_id")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user


def wechat_login(code: str, db: Session) -> tuple[str, User]:
    """
    模拟微信登录：接收code，创建或查找用户，返回JWT token和用户对象。
    实际生产环境需要调用微信API通过code换取openid和用户信息。
    """
    # 模拟：使用code生成一个模拟的openid
    if not code or len(code) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid WeChat code",
        )

    # 用code的hash作为模拟openid
    import hashlib
    mock_openid = "wx_" + hashlib.md5(code.encode()).hexdigest()

    # 查找已有用户
    user = db.query(User).filter(User.openid == mock_openid).first()

    if user is None:
        # 创建新用户
        user = User(
            openid=mock_openid,
            nickname=f"用户{str(uuid.uuid4())[:8]}",
            avatar_url="https://via.placeholder.com/150",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # 生成JWT token
    token = create_access_token({"user_id": user.id, "openid": user.openid})

    return token, user
