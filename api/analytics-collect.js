const {
  buildCounterKeys,
  classifyReferrer,
  getDateStamp,
  hitCount,
  json,
  normalizeEvent,
  normalizePath,
  setCors
} = require("./_analytics");

module.exports = async (req, res) => {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "POST") {
    json(res, 405, { ok: false, error: "method_not_allowed" });
    return;
  }

  let payload = {};
  if (typeof req.body === "string") {
    payload = JSON.parse(req.body || "{}");
  } else if (Buffer.isBuffer(req.body)) {
    payload = JSON.parse(req.body.toString("utf8") || "{}");
  } else if (typeof req.body === "object" && req.body) {
    payload = req.body;
  }

  const path = normalizePath(payload.path);
  const eventName = normalizeEvent(payload.eventName);
  const source = classifyReferrer(payload.referrer);
  const dateStamp = getDateStamp();

  try {
    const keys = buildCounterKeys({ eventName, path, source, dateStamp });
    await Promise.all(keys.map((key) => hitCount(key)));
    json(res, 202, { ok: true });
  } catch (error) {
    json(res, 500, {
      ok: false,
      error: "analytics_write_failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
};
