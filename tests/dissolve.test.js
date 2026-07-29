const assert = require("assert");
const dissolve = require("../js/dissolve.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

const D = dissolve.DEFAULTS;

test("文字飞完就算清空，不必等光散尽", () => {
  // 若等到整段结束（1000ms）才清空 input，用户会看到"字没了但还不能输入"
  assert.strictEqual(dissolve.frame(D.outDur - 1).textGone, false);
  assert.strictEqual(dissolve.frame(D.outDur).textGone, true);
  assert.strictEqual(dissolve.frame(D.outDur).done, false, "此时整段动画还没结束，光还在散");
  assert.strictEqual(dissolve.frame(D.dur).done, true);
});

test("镜像层向上飞、同时淡出并模糊，三者在 outDur 处同时到位", () => {
  const start = dissolve.frame(0);
  // 用容差而非 strictEqual：-12 * 0 得到的是负零，Object.is(-0, 0) 为 false
  assert.ok(Math.abs(start.mirrorY) < 1e-9, `起始位移应为 0，实际 ${start.mirrorY}`);
  assert.strictEqual(start.mirrorOpacity, 1);
  assert.ok(Math.abs(start.mirrorBlur) < 1e-9);

  const end = dissolve.frame(D.outDur);
  assert.ok(Math.abs(end.mirrorY + D.outFly) < 0.01, "位移应到达 -outFly");
  assert.ok(end.mirrorOpacity < 0.01, "应已淡尽");
  assert.ok(Math.abs(end.mirrorBlur - D.blur) < 0.01);

  // ease-out：前半程就该走完大部分位移，否则观感是"匀速滑走"
  const mid = dissolve.frame(D.outDur / 2);
  assert.ok(Math.abs(mid.mirrorY) > D.outFly * 0.9, `半程应已走完九成，实际 ${mid.mirrorY}`);
});

test("光的包络：延迟起步 → 快速冲到峰值 → 长尾衰减", () => {
  assert.strictEqual(dissolve.glowEnvelope(0), 0, "延迟内不该有光");
  assert.strictEqual(dissolve.glowEnvelope(D.glowDelay), 0);

  const peakAt = D.glowDelay + (D.dur - D.glowDelay) * D.glowPeakAt;
  assert.ok(Math.abs(dissolve.glowEnvelope(peakAt) - D.glowOpacity) < 0.001, "峰值应等于 glowOpacity");

  // 上升段远短于衰减段 —— 这是"闪一下再慢慢散"的关键
  const rise = peakAt - D.glowDelay;
  const fall = D.dur - peakAt;
  assert.ok(fall > rise * 4, `衰减段应远长于上升段，实际 rise=${rise} fall=${fall}`);

  assert.ok(dissolve.glowEnvelope(D.dur) < 0.001, "结束时必须归零，否则会留一层残影");
  assert.strictEqual(dissolve.glowEnvelope(D.dur + 500), 0, "超出时长后不能变成负数");
});

test("每个词各有一条 radial-gradient，圆心落在词的中点", () => {
  const words = [
    { left: 0, width: 40, height: 14 },
    { left: 60, width: 20, height: 14 }
  ];
  const css = dissolve.glowBackground(words, 0.4);
  const layers = css.split("radial-gradient").length - 1;
  assert.strictEqual(layers, 2, "两个词就该有两层，合成一层会失去逐词的层次");
  assert.ok(css.includes("at 20.0px 50%"), "第一个词的圆心应在 0+40/2");
  assert.ok(css.includes("at 70.0px 50%"), "第二个词的圆心应在 60+20/2");
  // 长词的光更宽
  const rx = [...css.matchAll(/radial-gradient\((\d+\.\d)px/g)].map((m) => Number(m[1]));
  assert.ok(rx[0] > rx[1], "宽词的光半径应更大");
});

test("没有词或亮度为零时不产生任何图层", () => {
  assert.strictEqual(dissolve.glowBackground([], 0.4), "");
  assert.strictEqual(dissolve.glowBackground([{ left: 0, width: 10, height: 10 }], 0), "");
  assert.strictEqual(dissolve.glowBackground(null, 0.4), "");
});

// CJK 没有空格。若整句被当成一个词，就只剩一大坨光，逐词蒸发的层次全没了。
test("分词同时支持中英日：CJK 逐字，拉丁按空格", () => {
  assert.deepStrictEqual(dissolve.splitWords("wada arco"), ["wada", "arco"]);
  assert.deepStrictEqual(dissolve.splitWords("画师"), ["画", "师"]);
  assert.deepStrictEqual(dissolve.splitWords("よむ"), ["よ", "む"]);
  assert.deepStrictEqual(dissolve.splitWords("tesin 画师"), ["tesin", "画", "师"]);
  assert.deepStrictEqual(dissolve.splitWords(""), []);
  assert.deepStrictEqual(dissolve.splitWords(null), []);
});

test("零宽度的词不会算出非法半径", () => {
  const css = dissolve.glowBackground([{ left: 5, width: 0, height: 0 }], 0.3);
  assert.ok(!/-\d/.test(css), "不得出现负数");
  assert.ok(css.includes("radial-gradient"));
});

console.log("dissolve tests passed");
