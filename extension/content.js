/**
 * ============================================================
 * AI Job Copilot — LinkedIn Auto-Fetcher (Content Script)
 * ============================================================
 *
 * HOW IT WORKS:
 * 1. Runs automatically on any LinkedIn page.
 * 2. Uses a MutationObserver to watch for dynamically loaded content.
 * 3. Detects job-related content using TWO strategies:
 *    a) CSS selectors for known LinkedIn containers
 *    b) FALLBACK: scans ALL text blocks for hiring keywords
 * 4. Sends raw text to backend → Gemini 2.5 Flash → saved to DB.
 *
 * WHY FALLBACK MATTERS:
 * LinkedIn changes their CSS class names frequently, so we can't
 * rely only on specific selectors. The fallback scans every
 * <div>, <span>, <p> block that's long enough and contains
 * hiring keywords. This makes it resilient to LinkedIn's changes.
 * ============================================================
 */

// ─── Configuration ─────────────────────────────────────────────
const API_URL = "http://127.0.0.1:8000/jobs/extract";
const SCAN_DEBOUNCE_MS = 5000;
const MIN_TEXT_LENGTH = 80;

// ─── State ─────────────────────────────────────────────────────
const sentFingerprints = new Set();
let scanTimeout = null;
let totalSaved = 0;
let isProcessing = false;
const requestQueue = [];
let lastScanTime = 0;

// ─── Hiring Keywords ───────────────────────────────────────────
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
  "drop your resume",
  "interested candidates",
  "walk-in",
  "walkin",
  "immediate joiner",
  "fresher",
  "freshers",
  "is hiring",
  "are hiring",
  "actively hiring",
  "urgently hiring",
  "urgent requirement",
  "vacancy",
  "vacancies",
  "openings",
  "work from home",
  "wfh",
  "remote opportunity",
];

// ─── Utility: Create a simple fingerprint from text ────────────
function fingerprint(text) {
  const trimmed = text.trim().substring(0, 200).toLowerCase().replace(/\s+/g, " ");
  let hash = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString();
}

// ─── Utility: Process the request queue one at a time ──────────
async function processQueue() {
  if (isProcessing || requestQueue.length === 0) return;

  isProcessing = true;
  const rawText = requestQueue.shift();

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
        chrome.storage.local.set({ jobsSaved: totalSaved });
        console.log(
          `%c✅ [AI Job Copilot] Saved: ${data.job.role} at ${data.job.company}`,
          "color: #22c55e; font-weight: bold;"
        );
      } else if (data.status === "skipped") {
        console.log(
          `%c⏭️ [AI Job Copilot] Skipped duplicate: ${data.company} — ${data.role}`,
          "color: #f59e0b;"
        );
      }
    } else {
      const errText = await response.text();
      // If rate limited (either actual 429, or 500 containing 429 from Gemini)
      if (response.status === 429 || (response.status === 500 && (errText.includes("429") || errText.includes("RESOURCE_EXHAUSTED")))) {
        console.warn(
          `%c⏳ [AI Job Copilot] Rate limited by Gemini — pausing for 60 seconds...`,
          "color: #f59e0b; font-weight: bold;"
        );
        // Don't run the finally block's timeout
        isProcessing = false;
        if (requestQueue.length > 0) {
          setTimeout(processQueue, 60000); // Wait 60 seconds
        }
        return;
      }
      console.warn(
        `%c⚠️ [AI Job Copilot] Backend error ${response.status}: ${errText.substring(0, 150)}`,
        "color: #f97316;"
      );
      // On regular errors, use normal delay
      isProcessing = false;
      if (requestQueue.length > 0) {
        setTimeout(processQueue, 6000);
      }
    }
  } catch (error) {
    console.warn(
      `%c❌ [AI Job Copilot] Backend unreachable — is uvicorn running on port 8000?`,
      "color: #ef4444;"
    );
    // On network errors, use normal delay
    isProcessing = false;
    if (requestQueue.length > 0) {
      setTimeout(processQueue, 6000);
    }
  }
}

// ─── Utility: Add text to the processing queue ─────────────────
function enqueue(rawText, source) {
  console.log(
    `%c🔍 [AI Job Copilot] Found ${source}, queuing for AI extraction...`,
    "color: #3b82f6; font-weight: bold;"
  );
  requestQueue.push(rawText);
  processQueue();
}

// ─── Check if text contains hiring keywords ────────────────────
function containsHiringKeyword(text) {
  const lower = text.toLowerCase();
  return HIRING_KEYWORDS.some((kw) => lower.includes(kw));
}

// ─── Check and enqueue text if it's new ────────────────────────
function tryEnqueue(text, source) {
  if (text.length < MIN_TEXT_LENGTH) return false;

  const fp = fingerprint(text);
  if (sentFingerprints.has(fp)) return false;

  sentFingerprints.add(fp);
  enqueue(text, source);
  return true;
}

// ─── Strategy 1: Known LinkedIn selectors ──────────────────────
// These may break when LinkedIn updates their UI, but they are precise.
function scanWithSelectors() {
  let found = 0;

  // --- LinkedIn Jobs Page selectors ---
  const jobSelectors = [
    ".jobs-details__main-content",
    ".jobs-unified-top-card",
    ".jobs-description-content__text",
    ".jobs-description__content",
    ".job-details-jobs-unified-top-card__primary-description-container",
    ".jobs-search__job-details",
    '[class*="jobs-details"]',
    '[class*="job-card-container"]',
  ];

  // --- LinkedIn Feed selectors ---
  const feedSelectors = [
    ".feed-shared-update-v2__description-wrapper",
    ".feed-shared-text",
    ".feed-shared-inline-show-more-text",
    ".update-components-text",
    '[class*="feed-shared-text"]',
    '[class*="update-components-text"]',
    '[data-test-id="main-feed-activity-content"]',
  ];

  // --- LinkedIn Search Results selectors ---
  const searchSelectors = [
    ".search-results-container",
    '[class*="reusable-search"]',
    '[class*="search-result"]',
    ".entity-result__content-column",
  ];

  const allSelectors = [...jobSelectors, ...feedSelectors, ...searchSelectors];

  allSelectors.forEach((selector) => {
    try {
      document.querySelectorAll(selector).forEach((el) => {
        const text = el.innerText.trim();
        // For job page selectors, we don't need hiring keywords (they're already job listings)
        if (jobSelectors.includes(selector)) {
          if (tryEnqueue(text, "job listing")) found++;
        } else {
          // For feed/search, check for hiring keywords
          if (containsHiringKeyword(text)) {
            if (tryEnqueue(text, "hiring post")) found++;
          }
        }
      });
    } catch (e) {
      // Invalid selector, skip silently
    }
  });

  return found;
}

// ─── Strategy 2: FALLBACK — Scan all text blocks ───────────────
// If LinkedIn changes their class names, this still works by
// scanning every visible text block on the page.
function scanFallback() {
  let found = 0;

  // Get all text-containing elements on the page
  const candidates = document.querySelectorAll(
    "div, span, p, article, section, li"
  );

  candidates.forEach((el) => {
    // Skip elements that are too small or too large (likely wrappers)
    const text = el.innerText?.trim();
    if (!text || text.length < MIN_TEXT_LENGTH || text.length > 5000) return;

    // Skip if this element has many child elements (it's a wrapper, not a post)
    if (el.children.length > 15) return;

    // Only proceed if it contains hiring keywords
    if (!containsHiringKeyword(text)) return;

    if (tryEnqueue(text, "hiring post (fallback scan)")) found++;
  });

  return found;
}

// ─── Master Scanner ────────────────────────────────────────────
function runScan() {
  const now = Date.now();
  if (now - lastScanTime < SCAN_DEBOUNCE_MS) return;
  lastScanTime = now;

  console.log(
    `%c🔄 [AI Job Copilot] Scanning page...`,
    "color: #64748b;"
  );

  // Try known selectors first
  let found = scanWithSelectors();

  // If nothing found with selectors, use the fallback
  if (found === 0) {
    found = scanFallback();
  }

  if (found === 0) {
    console.log(
      `%c💤 [AI Job Copilot] No new hiring posts detected on this page.`,
      "color: #64748b;"
    );
  }
}

// ─── MutationObserver Setup ────────────────────────────────────
const observer = new MutationObserver(() => {
  if (scanTimeout) clearTimeout(scanTimeout);
  scanTimeout = setTimeout(runScan, SCAN_DEBOUNCE_MS);
});

function startObserving() {
  const target =
    document.querySelector("main") ||
    document.getElementById("main") ||
    document.querySelector('[role="main"]') ||
    document.body;

  observer.observe(target, {
    childList: true,
    subtree: true,
  });
}

// ─── Initial Scan ──────────────────────────────────────────────
setTimeout(() => {
  startObserving();
  runScan();
}, 4000);

console.log(
  `%c🚀 [AI Job Copilot] Auto-fetcher activated! Monitoring LinkedIn...`,
  "color: #22c55e; font-weight: bold; font-size: 14px;"
);
