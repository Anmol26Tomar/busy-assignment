const DEFAULT_INTERVAL_MS = 14 * 60 * 1000;

/**
 * Starts a periodic HTTP keep-alive ping (every 14 minutes by default) so Render
 * free-tier web services do not spin down after 15 minutes of inbound inactivity.
 *
 * Uses KEEP_ALIVE_URL if provided, or falls back to Render's built-in
 * RENDER_EXTERNAL_URL + "/api/health".
 */
function resolveKeepAliveTarget({ keepAliveUrl, renderExternalUrl } = {}) {
  const explicit = String(keepAliveUrl || "").trim();
  if (explicit) return explicit;

  const renderBase = String(renderExternalUrl || "").trim().replace(/\/+$/, "");
  if (renderBase) return `${renderBase}/api/health`;

  return "";
}

function startKeepAlive({
  targetUrl,
  intervalMs = DEFAULT_INTERVAL_MS,
  fetchImpl = globalThis.fetch,
  logger = console,
} = {}) {
  if (!targetUrl || typeof fetchImpl !== "function") {
    return null;
  }

  const ping = async () => {
    try {
      const response = await fetchImpl(targetUrl, {
        method: "GET",
        headers: { "User-Agent": "FleetOps-KeepAlive/1.0" },
        signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined,
      });
      if (!response.ok) {
        logger.warn(`Keep-alive ping returned HTTP ${response.status} for ${targetUrl}`);
      }
    } catch (err) {
      logger.warn(`Keep-alive ping failed for ${targetUrl}:`, err.message);
    }
  };

  const timer = setInterval(ping, intervalMs);
  if (typeof timer.unref === "function") {
    timer.unref();
  }

  logger.log(
    `Keep-alive cron active: pinging ${targetUrl} every ${Math.round(intervalMs / 60000)} minutes`
  );

  return {
    targetUrl,
    intervalMs,
    ping,
    stop: () => clearInterval(timer),
  };
}

module.exports = {
  DEFAULT_INTERVAL_MS,
  resolveKeepAliveTarget,
  startKeepAlive,
};
