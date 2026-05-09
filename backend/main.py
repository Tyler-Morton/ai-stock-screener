import os
import json
import logging
from contextlib import asynccontextmanager
from typing import Optional, List

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from database import init_db, get_connection
from models import (
    ScreenQuery, ScreenResponse, UserCreate, UserLogin, Token,
    SaveScreenRequest, ChartBar,
)
from auth import create_user, authenticate_user, create_access_token, get_user_from_token
from screener import run_screen
from data_fetcher import fetch_single_stock

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    logger.info("ClearScreen API started")
    yield
    logger.info("ClearScreen API shutting down")


app = FastAPI(title="ClearScreen API", version="1.0.0", lifespan=lifespan)

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_optional_user(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ", 1)[1]
    return get_user_from_token(token)


def get_required_user(authorization: Optional[str] = Header(None)) -> dict:
    user = get_optional_user(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    return user


# ── Health ──────────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {"status": "ok"}


# ── Auth ─────────────────────────────────────────────────────────────────────

@app.post("/api/auth/signup", response_model=Token)
async def signup(body: UserCreate):
    user = create_user(body.email, body.password)
    if not user:
        raise HTTPException(status_code=400, detail="Email already registered")
    token = create_access_token({"sub": str(user["id"])})
    return {"access_token": token, "token_type": "bearer"}


@app.post("/api/auth/login", response_model=Token)
async def login(body: UserLogin):
    user = authenticate_user(body.email, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token({"sub": str(user["id"])})
    return {"access_token": token, "token_type": "bearer"}


# ── Screener ─────────────────────────────────────────────────────────────────

@app.post("/api/screen")
async def screen_stocks(body: ScreenQuery, user: Optional[dict] = Depends(get_optional_user)):
    if not body.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    try:
        result = await run_screen(body.query)
        return result
    except Exception as e:
        logger.error(f"Screening error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Screening failed: {str(e)}")


# ── Chart data ────────────────────────────────────────────────────────────────

@app.get("/api/stock/{symbol}/chart")
async def get_chart(symbol: str, period: str = "6mo", interval: str = "1d"):
    symbol = symbol.upper()
    df = fetch_single_stock(symbol, period=period, interval=interval)
    if df is None:
        raise HTTPException(status_code=404, detail=f"No data found for {symbol}")

    bars = []
    for ts, row in df.iterrows():
        # Convert timestamp to Unix seconds
        unix_ts = int(ts.timestamp()) if hasattr(ts, "timestamp") else int(ts) // 10**9
        bars.append({
            "time": unix_ts,
            "open": round(float(row["open"]), 4),
            "high": round(float(row["high"]), 4),
            "low": round(float(row["low"]), 4),
            "close": round(float(row["close"]), 4),
            "volume": float(row["volume"]),
        })

    return {"symbol": symbol, "bars": bars}


# ── Saved screens ─────────────────────────────────────────────────────────────

@app.get("/api/screens/saved")
async def get_saved_screens(user: dict = Depends(get_required_user)):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, query, filters, result_count, created_at FROM saved_screens "
            "WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
            (user["id"],)
        )
        rows = cursor.fetchall()
        return [
            {
                "id": r["id"],
                "query": r["query"],
                "filters": json.loads(r["filters"]),
                "result_count": r["result_count"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


@app.post("/api/screens/save")
async def save_screen(body: SaveScreenRequest, user: dict = Depends(get_required_user)):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO saved_screens (user_id, query, filters, result_count) VALUES (?, ?, ?, ?)",
            (user["id"], body.query, json.dumps(body.filters), body.result_count)
        )
        conn.commit()
        return {"id": cursor.lastrowid, "message": "Screen saved"}
    finally:
        conn.close()


@app.delete("/api/screens/saved/{screen_id}")
async def delete_screen(screen_id: int, user: dict = Depends(get_required_user)):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM saved_screens WHERE id = ? AND user_id = ?",
            (screen_id, user["id"])
        )
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Screen not found")
        return {"message": "Screen deleted"}
    finally:
        conn.close()
