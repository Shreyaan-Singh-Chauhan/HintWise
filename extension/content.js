console.log("🚀 Leet Mentor Running");

function getCurrentCode() {
    return [...document.querySelectorAll(".cm-line")]
        .map(line => line.innerText)
        .join("\n");
}

setTimeout(() => {

    const title = document.querySelector("div.text-title-large")?.innerText;

    const difficulty = document.querySelector(
        '[class*="text-difficulty-easy"], [class*="text-difficulty-medium"], [class*="text-difficulty-hard"]'
    )?.innerText;

    const description = document.querySelector(
        '[data-track-load="description_content"]'
    )?.innerText;

    const code = getCurrentCode();

    const problemData = {
        title,
        difficulty,
        description,
        code
    };

    console.log(problemData);

    fetch("http://127.0.0.1:8000/chat", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        message: `
    Problem:
    ${problemData.title}

    Difficulty:
    ${problemData.difficulty}

    Description:
    ${problemData.description}

    Current Code:
    ${problemData.code}

    User:
    Give me ONE hint only.
    `
        })
    })
    .then(res => res.json())
    .then(data => {
        console.log("🤖 AI:", data.response);
    });

}, 3000);