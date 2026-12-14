from typing import Literal

from pydantic import BaseModel


class ChatRequest(BaseModel):
    session_id: str
    user_id: str = "anonymous"
    mode: Literal["hint", "chat"] = "hint"
    message: str = ""
    problem_title: str = ""
    difficulty: str = ""
    language: str = ""
    description: str = ""
    user_code: str = ""


class ChatResponse(BaseModel):
    response: str
    hint_level: int = 0


class ResetRequest(BaseModel):
    session_id: str
