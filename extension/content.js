// Only job: read the problem from the LeetCode page when the popup asks.
// Fallback only. The popup normally reads the full code straight from the Monaco
// editor model. (".cm-line" is the *testcase* box, not the solution editor.)
function getCurrentCode() {
    const lines = [...document.querySelectorAll(".monaco-editor .view-lines .view-line")];
    return lines
        .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
        .map(l => l.innerText.replace(/\u00a0/g, " "))
        .join("\n");
}

function getTitle() {
    const fromPage = document.querySelector("div.text-title-large")?.innerText?.trim();
    if (fromPage) return fromPage;
    // Fallback 1: the tab title, e.g. "Add Two Numbers - LeetCode"
    const fromTab = document.title.replace(/\s*[-|]\s*LeetCode.*$/i, "").trim();
    if (fromTab && !/^leetcode$/i.test(fromTab)) return fromTab;
    // Fallback 2: the URL slug, e.g. add-two-numbers
    const slug = location.pathname.split("/")[2] || "";
    return slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function getProblemData() {
    return {
        session_id: location.pathname.split("/")[2] || "default",
        problem_title: getTitle(),
        difficulty: document.querySelector(
            '[class*="text-difficulty-easy"], [class*="text-difficulty-medium"], [class*="text-difficulty-hard"]'
        )?.innerText ?? "",
        description: document.querySelector(
            '[data-track-load="description_content"]'
        )?.innerText ?? "",
        user_code: getCurrentCode(),
    };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "GET_PROBLEM") {
        sendResponse(getProblemData());
    }
});
