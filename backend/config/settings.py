import os
from pathlib import Path

try:  # load backend/.env before anything reads the environment
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
except ImportError:
    pass

# Which engine answers: "ollama" (local) or "openai" (any OpenAI-compatible API:
# Gemini, OpenAI, Groq, OpenRouter...). Set in backend/.env.
LLM_PROVIDER = os.environ.get("LLM_PROVIDER", "ollama").lower()
LLM_BASE_URL = os.environ.get("LLM_BASE_URL", "")
LLM_API_KEY = os.environ.get("LLM_API_KEY", "")
LLM_MODEL = os.environ.get("LLM_MODEL", "")
LLM_TIMEOUT = 90            # seconds before giving up instead of hanging for minutes

MODEL = "nemotron-3-nano:4b"  # used when LLM_PROVIDER=ollama

BASE_DIR = Path(__file__).resolve().parent.parent
PROMPT_PATH = BASE_DIR / "prompts" / "mentor.txt"

MAX_HINT_LEVEL = 3          # level 4 only when the student explicitly asks
MAX_HISTORY_MESSAGES = 10   # recent turns sent to the model
MAX_DESCRIPTION_CHARS = 4000
NUM_CTX = 8192              # Ollama's default (~4k) can silently cut off long problems

# What each hint level must contain. Injected into every hint request.
LEVEL_INSTRUCTIONS = {
    1: (
        "HINT LEVEL 1 (observation). Point out the single most important observation about THIS "
        "problem that the student should notice, referring to concrete things in it (the input shape, "
        "what repeats, what the output depends on). Do NOT name the final algorithm or data structure. "
        "End with one specific guiding question. 2-4 sentences."
    ),
    2: (
        "HINT LEVEL 2 (technique). Name the technique or data structure that fits this problem and "
        "explain in 2-3 sentences WHY it fits (what it makes easy here). Do not give step-by-step "
        "instructions yet. End with one question that makes them apply it."
    ),
    3: (
        "HINT LEVEL 3 (outline). Give the algorithm as 3-5 short numbered steps in plain words, "
        "naming the exact variables or pointers to keep and the edge cases to handle. No code."
    ),
}

CHAT_INSTRUCTION = (
    "The student is asking a question or doubt (about a hint you gave or about the problem). "
    "Answer it directly and concretely in 1-3 short paragraphs, using this problem's actual "
    "details. If it helps, walk through a tiny example. Don't hand over full solution code "
    "unless they explicitly ask for it."
)

# Long-term memory (Cognee Cloud)
MEMORY_RECALL_TIMEOUT = 8   # seconds; skip memory rather than make the student wait
MEMORY_MAX_CHARS = 900
