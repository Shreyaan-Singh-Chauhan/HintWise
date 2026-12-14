from pathlib import Path
import ollama

MODEL = "qwen3:8b"

PROMPT = Path("prompts/mentor.txt").read_text()

from models.chat_models import ChatRequest

def ask_llm(request: ChatRequest):
    user_prompt = f"""
    Problem Title:
    {request.problem_title}

    Difficulty:
    {request.difficulty}

    Language:
    {request.language}

    Current Code:
    {request.user_code}

    Student Question:
    {request.message}
    """
    response = ollama.chat(
    model=MODEL,
    messages=[
        {
            "role": "system",
            "content": PROMPT
        },
        {
            "role": "user",
            "content": user_prompt
        }
    ]
)

    return response["message"]["content"]