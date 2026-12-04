from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers.api import router as api_router

app = FastAPI(
    title="MunshiAI API",
    description="Autonomous Voice, Receipt & Google Sheets Khata Agent",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.exception_handler(Exception)
async def _unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={"error": type(exc).__name__, "detail": str(exc)[:300]},
    )


@app.on_event("startup")
def _sync_sheets_on_startup() -> None:
    from app.db.repository import get_repository
    from app.services.sheets_sync import get_sheets_sync

    sheets = get_sheets_sync()
    if sheets.is_connected:
        repo = get_repository()
        sheets.sync_customers_if_empty(repo.list_customers())


def _resolve_frontend_dist() -> Path:
    configured = get_settings().FRONTEND_DIST_DIR
    if configured.exists():
        return configured
    # Inside Docker: /app/app/main.py -> parent.parent is /app -> /app/frontend/dist
    docker_candidate = Path(__file__).resolve().parent.parent / "frontend" / "dist"
    if docker_candidate.exists():
        return docker_candidate
    app_root_candidate = Path("/app/frontend/dist")
    if app_root_candidate.exists():
        return app_root_candidate
    return configured


def _mount_spa(application: FastAPI) -> None:
    dist_dir: Path = _resolve_frontend_dist()
    if not dist_dir.exists():
        return

    assets_dir = dist_dir / "assets"
    if assets_dir.exists():
        application.mount(
            "/assets", StaticFiles(directory=str(assets_dir)), name="assets"
        )

    samples_dir = dist_dir / "samples"
    if samples_dir.exists():
        application.mount(
            "/samples", StaticFiles(directory=str(samples_dir)), name="samples"
        )

    index_file = dist_dir / "index.html"
    if index_file.exists():

        @application.get("/{full_path:path}", include_in_schema=False)
        def serve_spa(full_path: str):
            candidate = dist_dir / full_path
            if full_path and candidate.is_file():
                return FileResponse(str(candidate))
            return FileResponse(str(index_file))


_mount_spa(app)
