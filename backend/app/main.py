import os
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from starlette.responses import JSONResponse

from app.config import settings
from app.core.logging import generate_request_id, request_id_var, setup_logging
from app.core.security import SecurityHeadersMiddleware
from app.routers import auth, billing, gdpr, meetings, organizations, reports, team, templates

# Setup logging
logger = setup_logging(settings.LOG_LEVEL, json_output=settings.LOG_JSON)

# Rate limiter
limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    logger.info("MeetingMind API starting up")
    yield
    logger.info("MeetingMind API shutting down")


app = FastAPI(title="MeetingMind API", version="1.0.0", lifespan=lifespan)

# State for rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security headers
app.add_middleware(SecurityHeadersMiddleware)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request ID middleware
@app.middleware("http")
async def add_request_id(request: Request, call_next):
    rid = generate_request_id()
    request_id_var.set(rid)
    response = await call_next(request)
    response.headers["X-Request-ID"] = rid
    return response


# File upload size check
@app.middleware("http")
async def check_upload_size(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length:
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if int(content_length) > max_bytes:
            return JSONResponse(
                status_code=413,
                content={"detail": f"File too large. Maximum size is {settings.MAX_UPLOAD_SIZE_MB}MB."},
            )
    return await call_next(request)


# API v1 router
api_v1 = APIRouter(prefix="/api/v1")
api_v1.include_router(auth.router)
api_v1.include_router(meetings.router)
api_v1.include_router(reports.router)
api_v1.include_router(billing.router)
api_v1.include_router(team.router)
api_v1.include_router(organizations.router)
api_v1.include_router(gdpr.router)
api_v1.include_router(templates.router)

app.include_router(api_v1)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
