from fastapi import APIRouter, HTTPException

from models.chat_models import ChatRequest, ChatResponse
from services.ollama_service import ask_llm

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    try:
        reply, level = ask_llm(request)
    except Exception as e:
        # Ollama down, model not pulled, etc. Don't leak a stack trace.
        raise HTTPException(
            status_code=503,
            detail=f"Model unavailable. Is Ollama running and the model pulled? ({type(e).__name__})",
        )
    return ChatResponse(response=reply, hint_level=level)
