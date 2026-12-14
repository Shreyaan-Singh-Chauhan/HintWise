from pydantic import BaseModel


class ChatRequest(BaseModel):
    session_id: str
    message: str
    problem_title: str
    difficulty: str
    language: str
    user_code: str


class ChatResponse(BaseModel):
    response: str