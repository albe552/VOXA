const ANALYTICS_NAMESPACE = "voxa_dk_v2";
const BOOKING_URL = "https://cal.com/voxa/voxa-intro";

const KNOWN_PAGES = [
  "/",
  "/ai-automation.html",
  "/ai-konsulenter.html",
  "/ai-kundeservice.html",
  "/ai-revision.html",
  "/ai-vvs.html",
  "/blog/",
  "/blog/5-maader-ai-sparer-tid.html",
  "/blog/ai-for-vvs-virksomheder.html",
  "/blog/ai-kundeservice-2026.html",
  "/blog/ai-medarbejdere-vs-chatbots.html",
  "/blog/gdpr-ai-datasikkerhed.html",
  "/blog/soegemaskineoptimering-for-danske-virksomheder.html",
  "/checkliste-ai-implementering.html",
  "/da-vidensbase.html",
  "/frisor.html"
];

const KNOWN_EVENTS = ["pageview", "booking_click", "phone_click", "email_click", "js_error", "resource_error", "slow_page"];
const KNOWN_SOURCES = ["direct", "google", "linkedin", "facebook", "instagram", "x", "other"];

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
}

function normalizePath(input) {
  if (!input || typeof input !== "string") return "/";
  try {
    const url = new URL(input, "https://voxa.dk");
    let path = url.pathname || "/";
    if (!path.startsWith("/")) path = `/${path}`;
    if (path === "/index.html") return "/";
    return path;
  } catch {
    return "/";
  }
}

function normalizeEvent(input) {
  return KNOWN_EVENTS.includes(input) ? input : "pageview";
}

function classifyReferrer(input) {
  if (!input || typeof input !== "string") return "direct";

  try {
    const host = new URL(input).hostname.toLowerCase();
    if (!host) return "direct";
    if (host.includes("google.")) return "google";
    if (host.includes("linkedin.")) return "linkedin";
    if (host.includes("facebook.") || host.includes("fb.")) return "facebook";
    if (host.includes("instagram.")) return "instagram";
    if (host === "t.co" || host.includes("twitter.") || host.includes("x.com")) return "x";
    if (host.includes("voxa.dk")) return "direct";
    return "other";
  } catch {
    return "other";
  }
}

function getDateStamp(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function getDateRange(days) {
  const result = [];
  const now = new Date();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
    result.push(getDateStamp(date));
  }
  return result;
}

function slugifyPath(path) {
  if (path === "/") return "home";
  return path.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "").toLowerCase() || "page";
}

function buildKey(parts) {
  return parts.join("__");
}

async function readCount(key) {
  const url = `https://abacus.jasoncameron.dev/get/${ANALYTICS_NAMESPACE}/${encodeURIComponent(key)}`;
  return requestAbacusValue(url);
}

async function hitCount(key) {
  const url = `https://abacus.jasoncameron.dev/hit/${ANALYTICS_NAMESPACE}/${encodeURIComponent(key)}`;
  return requestAbacusValue(url);
}

async function requestAbacusValue(url, attempt = 0) {
  const response = await fetch(url, { cache: "no-store" });
  const payload = await response.json().catch(() => null);

  if (response.ok) {
    return typeof payload?.value === "number" ? payload.value : 0;
  }

  const retryAfterSeconds = extractRetryAfterSeconds(payload?.error);
  if (response.status === 429 && attempt < 3 && retryAfterSeconds > 0) {
    await new Promise((resolve) => setTimeout(resolve, retryAfterSeconds * 1000));
    return requestAbacusValue(url, attempt + 1);
  }

  return 0;
}

function extractRetryAfterSeconds(message) {
  if (!message || typeof message !== "string") return 0;
  const match = message.match(/Try again in ([0-9.]+)s/i);
  if (!match) return 0;
  const seconds = Number.parseFloat(match[1]);
  return Number.isFinite(seconds) ? seconds : 0;
}

function buildCounterKeys({ eventName, path, source, dateStamp }) {
  const page = slugifyPath(path);
  return [
    buildKey(["event", eventName, "total"]),
    buildKey(["event", eventName, "day", dateStamp]),
    buildKey(["event", eventName, "page", page, "total"]),
    buildKey(["event", eventName, "page", page, "day", dateStamp]),
    buildKey(["event", eventName, "source", source, "total"]),
    buildKey(["event", eventName, "source", source, "day", dateStamp])
  ];
}

module.exports = {
  ANALYTICS_NAMESPACE,
  BOOKING_URL,
  KNOWN_EVENTS,
  KNOWN_PAGES,
  KNOWN_SOURCES,
  buildCounterKeys,
  classifyReferrer,
  getDateRange,
  getDateStamp,
  hitCount,
  json,
  normalizeEvent,
  normalizePath,
  readCount,
  setCors,
  slugifyPath
};
