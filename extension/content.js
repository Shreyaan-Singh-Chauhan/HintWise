// Only job: read the problem from the LeetCode page when the popup asks.
function getCurrentCode() {
    return [...document.querySelectorAll(".cm-line")]
        .map(line => line.innerText)
        .join("\n");
}

function getProblemData() {
    return {
        session_id: location.pathname.split("/")[2] || "default",
        problem_title: document.querySelector("div.text-title-large")?.innerText ?? "",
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
