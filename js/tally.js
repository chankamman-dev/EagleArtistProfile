(function initArtistLibraryTally(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryTally = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createTally() {
  "use strict";

  // 数字滚动。静态数字是「结果」，滚上去的数字是「刚数完」——
  // 后者让概览看起来是活的。
  //
  // 这里只放纯逻辑：给定进度算出该显示的数字、给定数值算出该用多久。
  // rAF 与 DOM 留给调用方，如此才能脱离浏览器测试。

  // 出场用的减速曲线：起步快、尾部极缓，数字在最后几帧几乎停住，
  // 读起来像「数到了」而不是「切到了」。
  function easeOut(t) {
    const p = t < 0 ? 0 : t > 1 ? 1 : t;
    return 1 - Math.pow(1 - p, 4);
  }

  // 时长随量级走：8 和 7004 用同样的时间会让小数字显得拖沓、
  // 大数字显得仓促。取对数增长并夹在可接受区间内。
  function durationFor(value) {
    const n = Math.abs(Number(value) || 0);
    if (n <= 1) return 0;
    return Math.round(Math.min(1100, Math.max(320, 260 * Math.log10(n + 1) + 200)));
  }

  function valueAt(from, to, elapsed, duration) {
    const start = Number(from) || 0;
    const end = Number(to) || 0;
    if (!duration || duration <= 0) return end;
    const progress = easeOut(elapsed / duration);
    // 取整必须朝终点方向收敛，否则最后一帧可能停在 6999 而不是 7004
    const raw = start + (end - start) * progress;
    return progress >= 1 ? end : Math.round(raw);
  }

  // 只有「值真的变了」才值得滚。每次重渲染都从 0 滚一遍会变成噪音 ——
  // 搜索、筛选都会触发重渲染。
  function shouldAnimate(previous, next, options) {
    const config = options || {};
    if (config.reducedMotion) return false;
    const to = Number(next);
    if (!Number.isFinite(to)) return false;
    const from = Number(previous);
    if (!Number.isFinite(from)) return to > 1;   // 首次出现：从 0 数上去
    return from !== to;
  }

  return { easeOut, durationFor, valueAt, shouldAnimate };
});
