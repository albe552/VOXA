const { json, readCount, setCors } = require("./_analytics");

function toStatus(value, warningThreshold, criticalThreshold) {
  if (value >= criticalThreshold) return "critical";
  if (value >= warningThreshold) return "warning";
  return "ok";
}

module.exports = async (req, res) => {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "GET") {
    json(res, 405, { ok: false, error: "method_not_allowed" });
    return;
  }

  try {
    const [
      pageviews,
      bookings,
      jsErrors,
      resourceErrors,
      slowPages
    ] = await Promise.all([
      readCount("event__pageview__total"),
      readCount("event__booking_click__total"),
      readCount("event__js_error__total"),
      readCount("event__resource_error__total"),
      readCount("event__slow_page__total")
    ]);

    const errorLoad = jsErrors + resourceErrors;
    const health = {
      traffic: toStatus(pageviews, 1, 10),
      conversion: toStatus(bookings, 1, 3),
      reliability: toStatus(errorLoad, 1, 3),
      speed: toStatus(slowPages, 1, 3)
    };

    const overall = health.reliability === "critical" || health.speed === "critical"
      ? "needs_attention"
      : Object.values(health).includes("warning")
        ? "watch"
        : "healthy";

    json(res, 200, {
      ok: true,
      overall,
      metrics: {
        pageviews,
        bookings,
        jsErrors,
        resourceErrors,
        slowPages
      },
      health
    });
  } catch (error) {
    json(res, 500, {
      ok: false,
      error: "site_health_failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
};
