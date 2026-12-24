// Does the slow model request so it keeps running even if the popup closes.
// Results are written to chrome.storage; the popup just renders storage.
const BACKEND = "http://127.0.0.1:8000/chat";

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "ASK") {
        handleAsk(msg);
        sendResponse({ ok: true });
    }
});

async function appendToChat(sessionId, entry, pending) {
    const key = `chat:${sessionId}`;
    const store = await chrome.storage.local.get(key);
    const chat = store[key] || [];
    if (entry) chat.push(entry);
    await chrome.storage.local.set({ [key]: chat, [`pending:${sessionId}`]: pending });
}

async function handleAsk({ payload, shownText }) {
    const sid = payload.session_id;
    await appendToChat(sid, { role: "user", text: shownText }, true);
    try {
        const res = await fetch(BACKEND, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(150000), // give up after 2.5 min instead of spinning forever
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || `Backend returned ${res.status}`);
        }
        const data = await res.json();
        await appendToChat(
            sid,
            { role: "mentor", text: data.response, level: data.hint_level, mode: payload.mode },
            false
        );
    } catch (e) {
        const text = e.name === "TimeoutError"
            ? "The model took too long (over 2.5 min). Check the backend terminal, or switch to a faster model."
            : e.message === "Failed to fetch"
            ? "Can't reach the backend. Is uvicorn running on port 8000?"
            : e.message;
        await appendToChat(sid, { role: "error", text }, false);
    }
}
