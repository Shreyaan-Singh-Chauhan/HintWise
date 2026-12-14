from fastapi import APIRouter

from models.chat_models import ChatRequest, ChatResponse
from services.ollama_service import ask_llm

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    reply = ask_llm(request)

    return ChatResponse(
        response=reply
    )