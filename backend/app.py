import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.health import router as health_router
from routes.ai import router as ai_router
from services import memory_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Wake the Cognee Cloud workspace in the background while the server starts.
    task = asyncio.create_task(memory_service.warm_up())
    yield
    task.cancel()


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://leetcode.com"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(ai_router)
