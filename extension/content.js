console.log("🚀 Leet Mentor Running");

const BACKEND = "http://127.0.0.1:8000/chat";

function getCurrentCode() {
    return [...document.querySelectorAll(".cm-line")]
        .map(line => line.innerText)
        .join("\n");
}

function getProblemData() {
    return {
        title: document.querySelector("div.text-title-large")?.innerText ?? "",
        difficulty: document.querySelector(
            '[class*="text-difficulty-easy"], [class*="text-difficulty-medium"], [class*="text-difficulty-hard"]'
        )?.innerText ?? "",
        description: document.querySelector(
            '[data-track-load="description_content"]'
        )?.innerText ?? "",
        code: getCurrentCode(),
    };
}

async function askForHint(message = "Give me ONE hint only.") {
    const p = getProblemData();
    // One session per problem, so hint levels and history are per-problem.
    const session_id = location.pathname.split("/")[2] || "default";

    const res = await fetch(BACKEND, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            session_id,
            message,
            problem_title: p.title,
            difficulty: p.difficulty,
            language: "",
            description: p.description,
            user_code: p.code,
        }),
    });
    if (!res.ok) throw new Error(`Backend returned ${res.status}`);
    return res.json();
}

// Temporary trigger (same as before): one hint 3s after load.
setTimeout(() => {
    askForHint()
        .then(data => console.log(`🤖 AI (hint ${data.hint_level}):`, data.response))
        .catch(err => console.error("Leet Mentor error:", err));
}, 3000);
