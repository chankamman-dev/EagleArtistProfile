const assert = require("assert");
const automation = require("../js/automation.js");

function test(name, fn) {
  try { fn(); console.log(`✓ ${name}`); }
  catch (error) { console.error(`✗ ${name}`); throw error; }
}

test("后台更新默认关闭且使用 24 小时间隔", () => {
  assert.deepStrictEqual(automation.normalizeSettings(), {
    enabled: false,
    intervalHours: 24,
    lastRunAt: 0,
    nextRunAt: 0,
    lastResult: { checked: 0, newCount: 0, failed: 0, skipped: 0, at: 0, reason: "" }
  });
});

test("非法间隔不会进入调度器", () => {
  assert.strictEqual(automation.normalizeSettings({ intervalHours: 1 }).intervalHours, 24);
  assert.strictEqual(automation.normalizeSettings({ intervalHours: 72 }).intervalHours, 72);
});

test("首次启用时使用明确 nextRunAt，不会凭空认定立即到期", () => {
  const now = 100000;
  const settings = { enabled: true, intervalHours: 24, nextRunAt: now + 5000 };
  assert.strictEqual(automation.isDue(settings, now), false);
  assert.strictEqual(automation.delayUntilDue(settings, now), 5000);
  assert.strictEqual(automation.isDue(settings, now + 5000), true);
});

test("完成一轮后记录汇总并安排下一轮", () => {
  const now = 200000;
  const result = automation.withCompletedRun(
    { enabled: true, intervalHours: 6 },
    { checked: 7, newCount: 3, failed: 1, skipped: 2, reason: "scheduled" },
    now
  );
  assert.strictEqual(result.lastRunAt, now);
  assert.strictEqual(result.nextRunAt, now + 6 * 60 * 60 * 1000);
  assert.deepStrictEqual(result.lastResult, {
    checked: 7, newCount: 3, failed: 1, skipped: 2, at: now, reason: "scheduled"
  });
});

test("关闭后不会留下下一次运行时间", () => {
  const result = automation.withNextRun({ enabled: false, intervalHours: 12 }, 300000);
  assert.strictEqual(result.nextRunAt, 0);
  assert.strictEqual(automation.delayUntilDue(result, 300000), null);
});

console.log("automation tests passed");
