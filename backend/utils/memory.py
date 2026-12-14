sessions = {}
hint_counts = {}


def get_history(session_id):
    return sessions.get(session_id, [])


def save_message(session_id, role, content):
    sessions.setdefault(session_id, []).append({"role": role, "content": content})


def get_hint_count(session_id):
    return hint_counts.get(session_id, 0)


def increment_hint_count(session_id):
    hint_counts[session_id] = hint_counts.get(session_id, 0) + 1


def reset_session(session_id):
    sessions.pop(session_id, None)
    hint_counts.pop(session_id, None)
