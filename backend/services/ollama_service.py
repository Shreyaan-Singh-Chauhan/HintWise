import re

import ollama

from config.settings import (
    MAX_DESCRIPTION_CHARS,
    MAX_HINT_LEVEL,
    MAX_HISTORY_MESSAGES,
    MODEL,
    PROMPT_PATH,
)
from models.chat_models import ChatRequest
from utils.memory import get_history, save_message

PROMPT = PROMPT_PATH.read_text(encoding="utf-8")

_THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL)


def _hint_level(session_id: str) -> int:
    """Next hint level = number of hints already given in this session + 1."""
    given = sum(1 for m in get_history(session_id) if m["role"] == "assistant")
    return min(given + 1, MAX_HINT_LEVEL)


def ask_llm(request: ChatRequest) -> tuple[str, int]:
    level = _hint_level(request.session_id)

    user_prompt = f"""Problem Title: {request.problem_title}
Difficulty: {request.difficulty}
Language: {request.language}

Problem Description (for your reference only, do not repeat it):
{request.description[:MAX_DESCRIPTION_CHARS]}

Student's Current Code:
{request.user_code}

Current hint level: {level}
Student message: {request.message}"""

    history = get_history(request.session_id)[-MAX_HISTORY_MESSAGES:]
    messages = [
        {"role": "system", "content": PROMPT},
        *history,
        {"role": "user", "content": user_prompt},
    ]

    response = ollama.chat(model=MODEL, messages=messages)
    reply = _THINK_RE.sub("", response["message"]["content"]).strip()

    save_message(request.session_id, "user", request.message)
    save_message(request.session_id, "assistant", reply)
    return reply, level
