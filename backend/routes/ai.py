from fastapi import APIRouter, BackgroundTasks, HTTPException
from starlette.concurrency import run_in_threadpool

from models.chat_models import ChatRequest, ChatResponse, ResetRequest
from services import memory_service
from services.ollama_service import ask_llm
from utils.memory import reset_session

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, background: BackgroundTasks):
    if request.mode == "chat" and not request.message.strip():
        raise HTTPException(status_code=422, detail="Message is empty.")

    # 1. What do we already know about this student?
    past = await memory_service.recall_profile(
        request.user_id,
        request.problem_title,
        request.message if request.mode == "chat" else "",
    )

    # 2. Ask the local model (blocking call, so run it off the event loop).
    try:
        reply, level = await run_in_threadpool(ask_llm, request, past)
    except Exception as e:
        raise HTTPException(
            status_code=503,
            detail=f"Model unavailable or timed out. Check Ollama / your API key and model name. ({type(e).__name__}: {str(e)[:120]})",
        )

    # 3. Save what happened to long-term memory after we've replied.
    background.add_task(
        memory_service.remember_turn,
        request.user_id,
        problem_title=request.problem_title,
        difficulty=request.difficulty,
        mode=request.mode,
        level=level,
        student_message=request.message,
        user_code=request.user_code,
        reply=reply,
    )
    return ChatResponse(response=reply, hint_level=level)


@router.post("/reset")
def reset(request: ResetRequest):
    reset_session(request.session_id)  # short-term only; Cognee memory is kept
    return {"status": "reset"}


@router.get("/memory/status")
def memory_status():
    return {"cognee_enabled": memory_service.ENABLED}
