import logging
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from database import get_connection

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    # A hard-coded fallback would let anyone who read this repo forge login tokens. Use a random secret
    # instead: logins just won't survive a restart until JWT_SECRET is set.
    JWT_SECRET = secrets.token_hex(32)
    logging.getLogger(__name__).warning("JWT_SECRET is not set; using a random per-process secret")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode["exp"] = expire
    return jwt.encode(to_encode, JWT_SECRET, algorithm=ALGORITHM)


def decode_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def create_user(email: str, password: str) -> Optional[dict]:
    conn = get_connection()
    try:
        cursor = conn.cursor()
        hashed = hash_password(password)
        cursor.execute(
            "INSERT INTO users (email, hashed_password) VALUES (?, ?)",
            (email, hashed)
        )
        conn.commit()
        user_id = cursor.lastrowid
        return {"id": user_id, "email": email}
    except Exception:
        return None
    finally:
        conn.close()


def authenticate_user(email: str, password: str) -> Optional[dict]:
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, email, hashed_password FROM users WHERE email = ?", (email,))
        row = cursor.fetchone()
        if not row:
            return None
        if not verify_password(password, row["hashed_password"]):
            return None
        return {"id": row["id"], "email": row["email"]}
    finally:
        conn.close()


def get_user_from_token(token: str) -> Optional[dict]:
    payload = decode_token(token)
    if not payload:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, email FROM users WHERE id = ?", (int(user_id),))
        row = cursor.fetchone()
        if not row:
            return None
        return {"id": row["id"], "email": row["email"]}
    finally:
        conn.close()
