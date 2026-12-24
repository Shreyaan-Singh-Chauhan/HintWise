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

// Round glass aquarium: the water (with the fish in it) rises while the mentor thinks.
const AQUARIUM_SVG = `
<svg class="aquarium" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <clipPath id="aq-clip"><circle cx="60" cy="64" r="43"/></clipPath>
    <linearGradient id="aq-water-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6fdccb" stop-opacity=".9"/>
      <stop offset="1" stop-color="#2a8f8a" stop-opacity=".95"/>
    </linearGradient>
  </defs>
  <circle class="aq-glass-fill" cx="60" cy="64" r="44"/>
  <g clip-path="url(#aq-clip)">
    <g class="aq-water">
      <g class="aq-wave"><path d="M-60 0 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V140 H-60 Z" fill="url(#aq-water-grad)"/></g>
      <circle class="aq-bubble" cx="52" cy="24" r="2.2"/>
      <circle class="aq-bubble" cx="66" cy="28" r="1.6"/>
      <circle class="aq-bubble" cx="58" cy="30" r="1.9"/>
      <g transform="translate(60 26)">
        <g class="aq-fish-swim">
          <path class="aq-tail" d="M-8 0 L-17 -7 Q-14 0 -17 7 Z" fill="#ff8a2b"/>
          <ellipse cx="0" cy="0" rx="9.5" ry="6" fill="#ffa24a"/>
          <path d="M-2 -5.6 Q2 -11 6 -5" fill="#ff8a2b"/>
          <path d="M2 4 Q4 8 -1 8.5" fill="#ff8a2b" opacity=".8"/>
          <circle cx="5" cy="-1.5" r="2" fill="#fff"/>
          <circle cx="5.6" cy="-1.4" r="1" fill="#1b2d26"/>
        </g>
      </g>
    </g>
    <circle cx="44" cy="106" r="3.2" fill="#9aa9a4"/>
    <circle cx="54" cy="107.5" r="2.4" fill="#c2b59b"/>
    <circle cx="70" cy="106.5" r="3" fill="#a39a8a"/>
    <circle cx="80" cy="107" r="2.2" fill="#8fa39c"/>
    <path class="aq-weed" d="M38 110 C33 100 43 94 38 83" fill="none" stroke="#3c9e6b" stroke-width="3" stroke-linecap="round"/>
    <path class="aq-weed b" d="M84 110 C89 101 79 95 84 86" fill="none" stroke="#2f8a5c" stroke-width="3" stroke-linecap="round"/>
  </g>
  <path class="aq-glass-line" d="M47 22 L47 14 M73 22 L73 14"/>
  <ellipse class="aq-glass-line" cx="60" cy="14" rx="14" ry="3.5"/>
  <circle class="aq-glass-line" cx="60" cy="64" r="44" stroke-dasharray="0"/>
  <path class="aq-shine" d="M29 52 A34 34 0 0 1 46 31"/>
</svg>`;

function loadingCard(startedAt) {
    const div = document.createElement("div");
    div.className = "msg loading";
    const wrap = document.createElement("div");
    wrap.innerHTML = AQUARIUM_SVG; // static markup only, no model output
    const elapsed = startedAt ? Math.max(0, (Date.now() - startedAt) / 1000) : 0;
    div.style.setProperty("--aq-elapsed", `-${elapsed.toFixed(2)}s`);
    const t = document.createElement("div");
    t.className = "aq-text";
    t.textContent = "Mentor is thinking (you can close this popup, the answer will wait)";
    div.append(wrap.firstElementChild, t);
    chatEl.appendChild(div);
}

function render(chat, pending, startedAt) {
    chatEl.innerHTML = "";
    if (!chat.length && !pending) {
        card("mentor", "Leet Mentor", "Click “Get hint” for a hint, or type a question below.");
    }
    for (const m of chat) {
        if (m.role === "user") card("user", "You", m.text);
        else if (m.role === "error") card("error", "Error", m.text);
        else card("mentor", m.mode === "hint" ? `Hint ${m.level}` : "Mentor", m.text);
    }
    if (pending) loadingCard(startedAt);
    chatEl.scrollTop = chatEl.scrollHeight;
    hintBtn.disabled = sendBtn.disabled = pending;
}

async function load() {
    const store = await chrome.storage.local.get([`chat:${sessionId}`, `pending:${sessionId}`, `pendingAt:${sessionId}`]);
    render(store[`chat:${sessionId}`] || [], !!store[`pending:${sessionId}`], store[`pendingAt:${sessionId}`]);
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
        await chrome.storage.local.set({
            [`pending:${problem.session_id}`]: true,
            [`pendingAt:${problem.session_id}`]: Date.now(),
        });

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


// ---------- Dark mode slider with an ink-spread wipe ----------
const themeToggle = document.getElementById("themeToggle");
themeToggle.checked = document.documentElement.dataset.theme === "dark";

// Polygon keyframes for a blob whose wobbly edge spreads outward like ink in water.
function inkKeyframes(cx, cy, R, steps = 30) {
    const N = 72, frames = [];
    for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const p = 1 - Math.pow(1 - t, 2.2);          // quick burst, slow soak
        const phase = t * 5;
        const calm = 1 - 0.65 * t;                   // edge settles as it grows
        const pts = [];
        for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2;
            const wob = 0.11 * Math.sin(3 * a + phase)
                      + 0.07 * Math.sin(5 * a - phase * 1.6)
                      + 0.04 * Math.sin(9 * a + phase * 2.2);
            const r = R * 1.3 * p * (1 + wob * calm);
            pts.push(`${(cx + r * Math.cos(a)).toFixed(1)}px ${(cy + r * Math.sin(a)).toFixed(1)}px`);
        }
        frames.push({ clipPath: `polygon(${pts.join(",")})` });
    }
    return frames;
}

function setTheme(dark, originEl) {
    const root = document.documentElement;
    const apply = () => {
        root.dataset.theme = dark ? "dark" : "light";
        try { localStorage.setItem("leetmentor-theme", root.dataset.theme); } catch (_) {}
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) {
        root.classList.add("theme-fade");
        apply();
        setTimeout(() => root.classList.remove("theme-fade"), 400);
        return;
    }
    const r = originEl.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
        root.animate(inkKeyframes(x, y, R), {
            duration: 950,
            easing: "linear",
            pseudoElement: "::view-transition-new(root)",
        });
    }).catch(() => {});
}

themeToggle.addEventListener("change", () => setTheme(themeToggle.checked, themeToggle.closest(".theme-switch")));
