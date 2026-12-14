from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.health import router as health_router
from routes.ai import router as ai_router

app = FastAPI()

# The extension's content script runs on https://leetcode.com, so the
# browser treats calls to 127.0.0.1:8000 as cross-origin.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://leetcode.com"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(ai_router)
