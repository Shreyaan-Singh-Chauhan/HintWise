import re

import ollama

from config.settings import (
    CHAT_INSTRUCTION,
    LEVEL_INSTRUCTIONS,
    MAX_DESCRIPTION_CHARS,
    MAX_HINT_LEVEL,
    MAX_HISTORY_MESSAGES,
    MODEL,
    NUM_CTX,
    PROMPT_PATH,
)
from models.chat_models import ChatRequest
from utils.memory import (
    get_hint_count,
    get_history,
    increment_hint_count,
    save_message,
)

PROMPT = PROMPT_PATH.read_text(encoding="utf-8")

_THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL)


def ask_llm(request: ChatRequest, past_memory: str = "") -> tuple[str, int]:
    given = get_hint_count(request.session_id)

    if request.mode == "hint":
        level = min(given + 1, MAX_HINT_LEVEL)
        instruction = LEVEL_INSTRUCTIONS[level]
        student_msg = "Give me the next hint."
    else:
        level = given  # chat doesn't advance the hint level
        instruction = CHAT_INSTRUCTION
        student_msg = request.message

    user_prompt = f"""PROBLEM: {request.problem_title} ({request.difficulty})

PROBLEM DESCRIPTION:
{request.description[:MAX_DESCRIPTION_CHARS]}

STUDENT'S CURRENT CODE ({request.language or "language not detected"}):
{request.user_code or "(empty)"}

WHAT YOU REMEMBER ABOUT THIS STUDENT FROM PAST SESSIONS (use it only where it helps this problem,
e.g. a mistake they repeat or a technique they keep missing; never mention a "memory system"):
{past_memory or "(nothing yet)"}

HINTS ALREADY GIVEN: {given}
YOUR TASK THIS TURN: {instruction}

STUDENT: {student_msg}"""

    print("\n===== PROMPT SENT TO MODEL =====\n", user_prompt, "\n================================\n", flush=True)

    history = get_history(request.session_id)[-MAX_HISTORY_MESSAGES:]
    messages = [
        {"role": "system", "content": PROMPT},
        *history,
        {"role": "user", "content": user_prompt},
    ]

    response = ollama.chat(model=MODEL, messages=messages, options={"num_ctx": NUM_CTX})
    reply = _THINK_RE.sub("", response["message"]["content"]).strip()

    # History keeps the short form (not the whole problem again each turn).
    save_message(request.session_id, "user", student_msg)
    save_message(request.session_id, "assistant", reply)
    if request.mode == "hint":
        increment_hint_count(request.session_id)
    return reply, level
