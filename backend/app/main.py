import asyncio
import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.incidents import router as incidents_router
from app.api.intelligence import router as intelligence_router
from app.api.metrics import router as metrics_router
from app.database.db import init_db
from app.services.discovery_service import discover_all_instances

logger = logging.getLogger("nexora.main")

_discovery_task = None


async def discovery_loop():
    """Background task to run EC2 discovery every 60 seconds."""
    # Run immediately on startup
    try:
        logger.info("Running initial EC2 discovery...")
        result = discover_all_instances()
        logger.info(f"Initial discovery completed: {result.get('instances_found', 0)} instances found")
    except Exception as e:
        logger.error(f"Initial discovery error: {e}")

    while True:
        try:
            await asyncio.sleep(60)
            logger.info("Running scheduled EC2 discovery...")
            result = discover_all_instances()
            logger.info(f"Discovery completed: {result.get('instances_found', 0)} instances found")
        except Exception as e:
            logger.error(f"Discovery loop error: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _discovery_task
    init_db()
    # Start background discovery task
    _discovery_task = asyncio.create_task(discovery_loop())
    logger.info("Started EC2 discovery background task")
    yield
    # Cleanup on shutdown
    if _discovery_task:
        _discovery_task.cancel()
        try:
            await _discovery_task
        except asyncio.CancelledError:
            pass
    logger.info("Stopped EC2 discovery background task")


# Configure CORS - restrict to specific origins in production
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")

app = FastAPI(
    title="Nexora API",
    description="Cloud Reliability and Automated Incident Response Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(incidents_router)
app.include_router(intelligence_router)
app.include_router(metrics_router)


@app.get("/")
def root():
    return {
        "message": "Nexora API is running",
        "status": "online",
        "version": "1.0.0",
    }


@app.get("/health")
def health():
    """Basic health check - returns 200 if service is running."""
    return {
        "status": "healthy",
        "service": "nexora-api",
        "version": "1.0.0",
    }


@app.get("/health/ready")
def readiness():
    """Readiness check - verifies database and AWS connectivity."""
    from app.database.db import get_db
    from app.services.cloudwatch_service import check_aws_connectivity
    
    checks = {}
    
    # Database check
    try:
        with get_db() as conn:
            conn.execute("SELECT 1")
        checks["database"] = "healthy"
    except Exception as e:
        checks["database"] = f"unhealthy: {e}"
    
    # AWS connectivity check (non-blocking)
    aws_result = check_aws_connectivity()
    checks["aws"] = "healthy" if aws_result.get("connected") else f"degraded: {aws_result.get('error', 'unknown')}"
    
    all_healthy = all(v == "healthy" for v in checks.values())
    
    return {
        "status": "ready" if all_healthy else "degraded",
        "checks": checks,
    }


@app.get("/health/live")
def liveness():
    """Liveness check - minimal check for Kubernetes probes."""
    return {"status": "alive"}