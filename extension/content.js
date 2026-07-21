/**
 * ============================================================
 * AI Job Copilot — LinkedIn Auto-Fetcher (Content Script)
 * ============================================================
 *
 * HOW IT WORKS:
 * 1. This script runs automatically on any LinkedIn page.
 * 2. It uses a MutationObserver to watch for new content loading
 *    as the user scrolls (LinkedIn loads content dynamically).
 * 3. It detects two types of job-related content:
 *    a) Job cards on the LinkedIn Jobs page (/jobs/)
 *    b) Feed posts on the LinkedIn homepage that mention hiring
 * 4. It extracts the raw text and sends it to the backend.
 * 5. The backend uses Gemini 2.5 Flash to parse and save the job.
 *
 * ANTI-SPAM PROTECTION:
 * - We keep a Set of text fingerprints to avoid sending the same
 *   content twice in one session.
 * - We debounce the observer so it doesn't fire on every tiny change.
 * ============================================================
 */

// ─── Configuration ─────────────────────────────────────────────
const API_URL = "http://127.0.0.1:8000/jobs/extract";
const SCAN_DEBOUNCE_MS = 2000; // Wait 2 seconds after scroll/mutation before scanning
const MIN_TEXT_LENGTH = 50;    // Ignore text snippets shorter than this

// ─── State ─────────────────────────────────────────────────────
const sentFingerprints = new Set();  // Tracks what we've already sent this session
let scanTimeout = null;              // Debounce timer
let totalSaved = 0;                  // Counter for the popup badge

// ─── Utility: Create a simple fingerprint from text ────────────
// We use a hash of the first 200 characters to identify duplicates.
function fingerprint(text) {
  const trimmed = text.trim().substring(0, 200).toLowerCase();
  let hash = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32-bit integer
  }
  return hash.toString();
}

// ─── Utility: Send raw text to the backend ─────────────────────
async function sendToBackend(rawText) {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw_text: rawText }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.status === "saved") {
        totalSaved++;
        // Persist the count so the popup can read it
        chrome.storage.local.set({ jobsSaved: totalSaved });
        console.log(
          `✅ [AI Job Copilot] Saved: ${data.job.role} at ${data.job.company}`
        );
      } else if (data.status === "skipped") {
        console.log(
          `⏭️ [AI Job Copilot] Skipped duplicate: ${data.role} at ${data.company}`
        );
      }
    } else {
      console.warn(`⚠️ [AI Job Copilot] Backend returned ${response.status}`);
    }
  } catch (error) {
    console.error("❌ [AI Job Copilot] Failed to reach backend:", error.message);
  }
}

// ─── Scanner: Detect job postings on the Jobs page ─────────────
// LinkedIn Jobs page uses specific CSS selectors for job cards.
function scanJobCards() {
  // These selectors target the job detail panel and job list items
  const selectors = [
    ".jobs-details__main-content",          // Full job detail panel
    ".job-card-container",                  // Individual job cards in list
    ".jobs-unified-top-card",               // Top card in job view
    ".jobs-description-content__text",      // Job description body
  ];

  selectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      const text = el.innerText.trim();
      if (text.length < MIN_TEXT_LENGTH) return;

      const fp = fingerprint(text);
      if (sentFingerprints.has(fp)) return;

      sentFingerprints.add(fp);
      console.log(`🔍 [AI Job Copilot] Found job card, sending to AI...`);
      sendToBackend(text);
    });
  });
}

// ─── Scanner: Detect hiring posts in the LinkedIn Feed ─────────
// People often post "We're hiring!" or "Looking for a developer" in their feed.
function scanFeedPosts() {
  // Keywords that indicate a post is about a job opportunity
  const HIRING_KEYWORDS = [
    "hiring",
    "we're looking for",
    "we are looking for",
    "join our team",
    "open position",
    "open role",
    "job opportunity",
    "job opening",
    "apply now",
    "looking for a",
    "seeking a",
    "we need a",
    "dm me",
    "drop your resume",
    "interested candidates",
    "walk-in",
    "walkin",
    "immediate joiner",
    "fresher",
    "freshers",
  ];

  // LinkedIn feed posts are rendered inside these containers
  const feedPostSelectors = [
    ".feed-shared-update-v2__description-wrapper",
    ".feed-shared-text",
    ".feed-shared-inline-show-more-text",
    ".update-components-text",
  ];

  feedPostSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      const text = el.innerText.trim();
      if (text.length < MIN_TEXT_LENGTH) return;

      const lowerText = text.toLowerCase();

      // Check if the post contains any hiring-related keywords
      const isHiringPost = HIRING_KEYWORDS.some((kw) => lowerText.includes(kw));
      if (!isHiringPost) return;

      const fp = fingerprint(text);
      if (sentFingerprints.has(fp)) return;

      sentFingerprints.add(fp);
      console.log(`📢 [AI Job Copilot] Found hiring post in feed, sending to AI...`);
      sendToBackend(text);
    });
  });
}

// ─── Master Scanner ────────────────────────────────────────────
// Decides what to scan based on the current URL.
function runScan() {
  const url = window.location.href;

  if (url.includes("/jobs")) {
    // We are on the LinkedIn Jobs page
    scanJobCards();
  }

  // Always scan feed posts (they can appear on any LinkedIn page)
  scanFeedPosts();
}

// ─── MutationObserver Setup ────────────────────────────────────
// LinkedIn is a Single Page App (SPA). It loads new content dynamically
// as you scroll or navigate. We use MutationObserver to watch for these
// DOM changes and re-scan the page.
const observer = new MutationObserver(() => {
  // Debounce: wait for mutations to settle before scanning
  if (scanTimeout) clearTimeout(scanTimeout);
  scanTimeout = setTimeout(runScan, SCAN_DEBOUNCE_MS);
});

// Start observing the entire document for new child elements
observer.observe(document.body, {
  childList: true,    // Watch for new elements being added
  subtree: true,      // Watch the entire DOM tree, not just direct children
});

// ─── Initial Scan ──────────────────────────────────────────────
// Run one scan immediately when the page first loads
setTimeout(runScan, 3000); // Wait 3 seconds for LinkedIn to finish rendering

console.log("🚀 [AI Job Copilot] Auto-fetcher activated! Monitoring LinkedIn...");
