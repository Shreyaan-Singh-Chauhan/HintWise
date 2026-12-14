from pathlib import Path

MODEL = "nemotron-3-nano:4b"

BASE_DIR = Path(__file__).resolve().parent.parent
PROMPT_PATH = BASE_DIR / "prompts" / "mentor.txt"

MAX_HINT_LEVEL = 3          # level 4 only when the student explicitly asks
MAX_HISTORY_MESSAGES = 8    # recent turns sent to the model
MAX_DESCRIPTION_CHARS = 4000
