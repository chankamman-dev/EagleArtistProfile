(function initArtistLibraryAutomation(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryAutomation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createAutomation() {
  "use strict";

  const INTERVALS = [6, 12, 24, 72, 168];

  function clampTimestamp(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
  }

  function normalizeInterval(value) {
    const number = Number(value);
    return INTERVALS.includes(number) ? number : 24;
  }

  function normalizeResult(value) {
    const source = value && typeof value === "object" ? value : {};
    return {
      checked: Math.max(0, Math.round(Number(source.checked) || 0)),
      newCount: Math.max(0, Math.round(Number(source.newCount) || 0)),
      failed: Math.max(0, Math.round(Number(source.failed) || 0)),
      skipped: Math.max(0, Math.round(Number(source.skipped) || 0)),
      at: clampTimestamp(source.at),
      reason: String(source.reason || "")
    };
  }

  function normalizeSettings(value) {
    const source = value && typeof value === "object" ? value : {};
    return {
      enabled: source.enabled === true,
      intervalHours: normalizeInterval(source.intervalHours),
      lastRunAt: clampTimestamp(source.lastRunAt),
      nextRunAt: clampTimestamp(source.nextRunAt),
      lastResult: normalizeResult(source.lastResult)
    };
  }

  function intervalMs(settings) {
    return normalizeSettings(settings).intervalHours * 60 * 60 * 1000;
  }

  function dueAt(settings, now) {
    const config = normalizeSettings(settings);
    if (!config.enabled) return 0;
    if (config.nextRunAt) return config.nextRunAt;
    if (config.lastRunAt) return config.lastRunAt + intervalMs(config);
    return (Number(now) || Date.now()) + 5000;
  }

  function isDue(settings, now) {
    const due = dueAt(settings, now);
    return Boolean(due && due <= (Number(now) || Date.now()));
  }

  function delayUntilDue(settings, now) {
    const due = dueAt(settings, now);
    return due ? Math.max(0, due - (Number(now) || Date.now())) : null;
  }

  function withNextRun(settings, now) {
    const at = Number(now) || Date.now();
    const config = normalizeSettings(settings);
    return { ...config, nextRunAt: config.enabled ? at + intervalMs(config) : 0 };
  }

  function withCompletedRun(settings, result, now) {
    const at = Number(now) || Date.now();
    const config = withNextRun(settings, at);
    return {
      ...config,
      lastRunAt: at,
      lastResult: normalizeResult({ ...result, at })
    };
  }

  return {
    INTERVALS,
    normalizeInterval,
    normalizeResult,
    normalizeSettings,
    intervalMs,
    dueAt,
    isDue,
    delayUntilDue,
    withNextRun,
    withCompletedRun
  };
});
