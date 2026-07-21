/**
 * Popup Script — Reads the saved job count from chrome.storage
 * and displays it in the popup badge.
 */
document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get("jobsSaved", (result) => {
    const count = result.jobsSaved || 0;
    document.getElementById("count").textContent = count;
  });
});
