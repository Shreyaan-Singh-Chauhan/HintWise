const RESET_URL = "http://127.0.0.1:8000/reset";

const chatEl = document.getElementById("chat");
const hintBtn = document.getElementById("hintBtn");
const sendBtn = document.getElementById("sendBtn");
const askInput = document.getElementById("askInput");
const askForm = document.getElementById("askForm");
const resetBtn = document.getElementById("resetBtn");
const problemEl = document.getElementById("problem");

let sessionId = null;

function card(cls, label, text) {
    const div = document.createElement("div");
    div.className = `msg ${cls}`;
    const l = document.createElement("div");
    l.className = "label";
    l.textContent = label;
    const t = document.createElement("div");
    t.textContent = text; // textContent: model output is never rendered as HTML
    div.append(l, t);
    chatEl.appendChild(div);
}

function render(chat, pending) {
    chatEl.innerHTML = "";
    if (!chat.length && !pending) {
        card("mentor", "Leet Mentor", "Click “Get hint” for a hint, or type a question below.");
    }
    for (const m of chat) {
        if (m.role === "user") card("user", "You", m.text);
        else if (m.role === "error") card("error", "Error", m.text);
        else card("mentor", m.mode === "hint" ? `Hint ${m.level}` : "Mentor", m.text);
    }
    if (pending) card("loading", "", "Mentor is thinking (you can close this popup, the answer will wait)");
    chatEl.scrollTop = chatEl.scrollHeight;
    hintBtn.disabled = sendBtn.disabled = pending;
}

async function load() {
    const store = await chrome.storage.local.get([`chat:${sessionId}`, `pending:${sessionId}`]);
    render(store[`chat:${sessionId}`] || [], !!store[`pending:${sessionId}`]);
}

function getProblem() {
    return new Promise(async (resolve, reject) => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.url?.startsWith("https://leetcode.com/problems/")) {
            return reject(new Error("Open a LeetCode problem page first."));
        }
        chrome.tabs.sendMessage(tab.id, { type: "GET_PROBLEM" }, async res => {
            if (chrome.runtime.lastError || !res) {
                return reject(new Error("Couldn't read the page. Refresh the LeetCode tab and try again."));
            }
            // Read the full solution + language straight from LeetCode's Monaco editor.
            try {
                const [{ result }] = await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    world: "MAIN",
                    func: () => {
                        const m = window.monaco?.editor;
                        const models = m?.getModels?.() ?? [];
                        const model = models.find(x => x.getLanguageId?.() !== "plaintext") ?? models[0];
                        return model ? { code: model.getValue(), language: model.getLanguageId?.() ?? "" } : null;
                    },
                });
                if (result) {
                    res.user_code = result.code;
                    res.language = result.language;
                }
            } catch (_) { /* keep the DOM-scraped fallback from content.js */ }
            resolve(res);
        });
    });
}

// Stable anonymous id for this browser, so Cognee can keep one memory per student.
async function getUserId() {
    const { user_id } = await chrome.storage.local.get("user_id");
    if (user_id) return user_id;
    const fresh = crypto.randomUUID();
    await chrome.storage.local.set({ user_id: fresh });
    return fresh;
}

async function ask(mode, shownText, message) {
    try {
        // Re-read the page now so the mentor sees your latest code.
        const problem = await getProblem();
        const payload = { ...problem, user_id: await getUserId(), mode, message };

        // Show the spinner immediately, before the background worker even starts.
        await chrome.storage.local.set({ [`pending:${problem.session_id}`]: true });

        chrome.runtime.sendMessage({ type: "ASK", shownText, payload }, () => {
            if (chrome.runtime.lastError) {
                // Background worker isn't running (extension not reloaded?).
                chrome.storage.local.set({ [`pending:${problem.session_id}`]: false });
                card("error", "Error", "Background worker not running. Go to chrome://extensions, reload Leet Mentor, then refresh the LeetCode tab.");
            }
        });
    } catch (e) {
        card("error", "Error", e.message);
    }
}

hintBtn.addEventListener("click", () => ask("hint", "Give me a hint", ""));

askForm.addEventListener("submit", e => {
    e.preventDefault();
    const text = askInput.value.trim();
    if (!text) return;
    askInput.value = "";
    ask("chat", text, text);
});

// Enter sends, Shift+Enter makes a new line.
askInput.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        askForm.requestSubmit();
    }
});

resetBtn.addEventListener("click", async () => {
    if (!sessionId) return;
    await chrome.storage.local.remove([`chat:${sessionId}`, `pending:${sessionId}`]);
    try {
        await fetch(RESET_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: sessionId }),
        });
    } catch (_) { /* backend off: local clear still worked */ }
    load();
});

// Re-render whenever the background worker writes a reply.
chrome.storage.onChanged.addListener((changes) => {
    if (sessionId && (changes[`chat:${sessionId}`] || changes[`pending:${sessionId}`])) load();
});

(async () => {
    try {
        const problem = await getProblem();
        sessionId = problem.session_id;
        problemEl.textContent = problem.problem_title;
    } catch (e) {
        hintBtn.disabled = sendBtn.disabled = true;
        card("error", "Leet Mentor", e.message);
        return;
    }
    load();
})();
