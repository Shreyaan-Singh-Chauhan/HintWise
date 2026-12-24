// Runs in <head> before first paint so the popup never flashes the wrong theme.
(function () {
    let theme = null;
    try { theme = localStorage.getItem("leetmentor-theme"); } catch (_) {}
    if (!theme) {
        theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.dataset.theme = theme;
})();
