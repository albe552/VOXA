const {
  KNOWN_EVENTS,
  KNOWN_PAGES,
  KNOWN_SOURCES,
  getDateRange,
  json,
  readCount,
  setCors,
  slugifyPath
} = require("./_analytics");

async function buildSeries(eventName, days) {
  const dates = getDateRange(days);
  const result = [];

  for (const date of dates) {
    const value = await readCount(`event__${eventName}__day__${date}`);
    result.push({ date, value });
  }

  return result;
}

async function buildBreakdown(eventName, dimension, values, days) {
  const suffix = days === 0 ? "total" : `day__${getDateRange(days).slice(-1)[0]}`;
  const rows = [];

  for (const value of values) {
    const normalizedValue = dimension === "page" ? slugifyPath(value) : value;
    const key = `event__${eventName}__${dimension}__${normalizedValue}__${suffix}`;
    const count = await readCount(key);
    rows.push({
      key: value,
      count
    });
  }

  return rows.filter((row) => row.count > 0).sort((a, b) => b.count - a.count);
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
    const days = Math.min(Math.max(Number.parseInt(String(req.query?.days || "5"), 10) || 5, 1), 14);
    const includeBreakdowns = req.query?.includeBreakdowns === "1";
    const [pageviews, bookings, jsErrors, resourceErrors, slowPages] = await Promise.all([
      buildSeries("pageview", days),
      buildSeries("booking_click", days),
      buildSeries("js_error", days),
      buildSeries("resource_error", days),
      buildSeries("slow_page", days)
    ]);

    const totals = [];
    for (const eventName of KNOWN_EVENTS) {
      totals.push(await readCount(`event__${eventName}__total`));
    }

    const topPages = includeBreakdowns
      ? await buildBreakdown("pageview", "page", KNOWN_PAGES, 0)
      : [];
    const sources = includeBreakdowns
      ? await buildBreakdown("pageview", "source", KNOWN_SOURCES, 0)
      : [];

    json(res, 200, {
      ok: true,
      windowDays: days,
      totals: Object.fromEntries(KNOWN_EVENTS.map((eventName, index) => [eventName, totals[index]])),
      series: {
        pageviews,
        bookings,
        jsErrors,
        resourceErrors,
        slowPages
      },
      topPages,
      sources
    });
  } catch (error) {
    json(res, 500, {
      ok: false,
      error: "analytics_read_failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
};
