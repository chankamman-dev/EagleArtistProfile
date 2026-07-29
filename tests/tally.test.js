const assert = require("assert");
const tally = require("../js/tally.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

// 最后一帧必须精确落在目标值上。用 Math.round 插值时，
// 若不在 progress>=1 处直接取终值，7004 可能停在 7003。
test("滚动结束时精确落在目标值，不会差一", () => {
  const d = 600;
  assert.strictEqual(tally.valueAt(0, 7004, d, d), 7004);
  assert.strictEqual(tally.valueAt(0, 7004, d + 50, d), 7004, "超时后仍返回终值");
  assert.strictEqual(tally.valueAt(0, 7004, 0, d), 0);
  // 中途是整数，不出现小数
  const mid = tally.valueAt(0, 7004, d / 2, d);
  assert.strictEqual(mid, Math.round(mid));
  assert.ok(mid > 0 && mid < 7004);
});

test("减速曲线让数字在尾部几乎停住", () => {
  // 半程时应该已经走完大半，读起来才是「数到了」而不是「匀速切换」
  assert.ok(tally.easeOut(0.5) > 0.9, `半程应超过 90%，实际 ${tally.easeOut(0.5)}`);
  assert.strictEqual(tally.easeOut(0), 0);
  assert.strictEqual(tally.easeOut(1), 1);
  assert.strictEqual(tally.easeOut(2), 1, "越界要夹住");
});

// 8 和 7004 用同样的时长，会让小数字拖沓、大数字仓促。
test("时长随量级增长，但夹在可接受区间内", () => {
  assert.strictEqual(tally.durationFor(0), 0, "0 和 1 不值得滚");
  assert.strictEqual(tally.durationFor(1), 0);
  const small = tally.durationFor(8);
  const large = tally.durationFor(7004);
  assert.ok(large > small, `大数字应更久：${small} vs ${large}`);
  assert.ok(small >= 320 && large <= 1100, `须夹在 320–1100：${small} / ${large}`);
});

// 搜索、筛选都会触发重渲染。每次都从 0 数一遍就成了噪音。
test("只有值真的变了才滚动", () => {
  assert.strictEqual(tally.shouldAnimate(40, 40), false, "值没变不该重滚");
  assert.strictEqual(tally.shouldAnimate(40, 41), true);
  assert.strictEqual(tally.shouldAnimate(undefined, 40), true, "首次出现从 0 数上去");
  assert.strictEqual(tally.shouldAnimate(undefined, 1), false, "首次就是 0/1 不值得滚");
  assert.strictEqual(tally.shouldAnimate(40, NaN), false, "拿不到数字时不滚");
});

test("尊重减弱动效设置", () => {
  assert.strictEqual(tally.shouldAnimate(0, 7004, { reducedMotion: true }), false);
});

console.log("tally tests passed");
