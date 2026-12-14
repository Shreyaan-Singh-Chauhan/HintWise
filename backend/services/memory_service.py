"""Long-term, per-student memory using Cognee Cloud.

- remember_turn(): after each mentor reply, store a short learning-log entry
  in that student's own Cognee dataset (runs in the background).
- recall_profile(): before each reply, ask Cognee what mistakes / techniques
  this student has struggled with, and return a short summary for the prompt.

Everything here fails soft: if Cognee is off, unreachable or slow, the mentor
just answers without long-term memory.
"""
import asyncio
import os
import re
from datetime import date

try:  # optional: load backend/.env if python-dotenv is installed
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from config.settings import MEMORY_RECALL_TIMEOUT, MEMORY_MAX_CHARS

ENABLED = bool(os.environ.get("COGNEE_SERVICE_URL") and os.environ.get("COGNEE_API_KEY"))

_cognee = None
_connect_lock = asyncio.Lock()
_connected = False


def dataset_for(user_id: str) -> str:
    safe = re.sub(r"[^a-zA-Z0-9_]", "_", user_id)[:60] or "anonymous"
    return f"hintwise_{safe}"


async def _client():
    """Connect to Cognee Cloud once (reads COGNEE_SERVICE_URL / COGNEE_API_KEY)."""
    global _cognee, _connected
    if not ENABLED:
        return None
    async with _connect_lock:
        if not _connected:
            import cognee
            await cognee.serve()
            _cognee, _connected = cognee, True
    return _cognee


def _text(item) -> str:
    # Remote mode returns plain dicts; local mode returns objects.
    if isinstance(item, dict):
        return str(item.get("text") or item.get("answer") or "")
    return str(getattr(item, "text", "") or "")


async def recall_profile(user_id: str, problem_title: str) -> str:
    if not ENABLED or user_id == "anonymous":
        return ""
    try:
        cognee = await _client()
        results = await asyncio.wait_for(
            cognee.recall(
                f"What mistakes, weak areas and techniques has this student struggled with or "
                f"needed help with in the past, especially related to: {problem_title}? "
                f"Answer briefly. If nothing is known, say so.",
                datasets=[dataset_for(user_id)],
                top_k=5,
            ),
            timeout=MEMORY_RECALL_TIMEOUT,
        )
        text = " ".join(t for t in (_text(r) for r in results) if t).strip()
        return text[:MEMORY_MAX_CHARS]
    except Exception as e:  # new user (no dataset yet), timeout, network, etc.
        print(f"[memory] recall skipped: {type(e).__name__}", flush=True)
        return ""


async def remember_turn(user_id: str, *, problem_title: str, difficulty: str, mode: str,
                        level: int, student_message: str, user_code: str, reply: str) -> None:
    if not ENABLED or user_id == "anonymous":
        return
    kind = f"asked for hint level {level}" if mode == "hint" else "asked a question"
    code = user_code.strip()[:1200] or "(no code written yet)"
    note = (
        f"Learning log for one student, {date.today().isoformat()}.\n"
        f"Problem: {problem_title} ({difficulty}).\n"
        f"The student {kind}: {student_message or 'next hint'}\n"
        f"Student's code at that moment:\n{code}\n"
        f"The mentor replied: {reply[:800]}\n"
        f"Note any mistake the student made and any technique or concept they needed."
    )
    try:
        cognee = await _client()
        await cognee.remember(note, dataset_name=dataset_for(user_id), run_in_background=True)
    except Exception as e:
        print(f"[memory] remember skipped: {type(e).__name__}", flush=True)
