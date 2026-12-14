from pydantic import BaseModel


class ChatRequest(BaseModel):
    session_id: str
    message: str = "Give me ONE hint only."
    problem_title: str = ""
    difficulty: str = ""
    language: str = ""
    description: str = ""
    user_code: str = ""


class ChatResponse(BaseModel):
    response: str
    hint_level: int = 1
