from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import create_tables
from app.routers import tasks, vulnerabilities, stats
from app.websocket.manager import manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_tables()
    yield


app = FastAPI(title="VulnScanner", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tasks.router)
app.include_router(vulnerabilities.router)
app.include_router(stats.router)


@app.websocket("/ws/tasks/{task_id}")
async def ws_task_progress(ws: WebSocket, task_id: str):
    await manager.connect(task_id, ws)
    try:
        while True:
            await ws.receive_text()  # Client pings
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        manager.disconnect(task_id, ws)
