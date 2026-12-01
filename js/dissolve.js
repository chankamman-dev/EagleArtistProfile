(function initArtistLibraryDissolve(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryDissolve = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createDissolve() {
  "use strict";

  // 清空搜索框时，文字向上飞散并溶解，每个词各自带一道光。
  //
  // 为什么必须逐帧算而不是写成 @keyframes：
  // 光的强度是「延迟 → 快速升到峰值 → 缓慢衰减」的包络，
  // 峰值位置（--glow-peak-at）是可调参数；更关键的是每个词的
  // radial-gradient 圆心与半径取决于**该词在这一行里的实际位置和宽度**，
  // 只有测量之后才知道，静态关键帧表达不了。
  //
  // 这里只放纯数学：给定已过毫秒数与词的位置，算出这一帧该长什么样。
  // DOM 与 rAF 留给调用方，如此才能脱离浏览器测试。

  const DEFAULTS = {
    dur: 1000,
    outDur: 400,
    outFly: 12,
    blur: 2,
    glowDelay: 50,
    glowPeakAt: 0.15,
    glowOpacity: 0.42,
    glowSpread: 1.5
  };

  function clamp01(value) {
    return value < 0 ? 0 : value > 1 ? 1 : value;
  }

  // cubic-bezier(0.22, 1, 0.36, 1) 的近似：起步快、收尾极缓。
  // 用五次方在数值上足够接近，省掉一个贝塞尔求解器。
  function easeOut(t) {
    const p = clamp01(t);
    return 1 - Math.pow(1 - p, 5);
  }

  // 光的包络。延迟之后线性升到峰值，再一路衰减到结束。
  // 衰减段远长于上升段，所以看起来是"闪一下再慢慢散掉"。
  function glowEnvelope(elapsed, options) {
    const o = { ...DEFAULTS, ...(options || {}) };
    const t = elapsed - o.glowDelay;
    if (t <= 0) return 0;
    const span = o.dur - o.glowDelay;
    if (span <= 0) return 0;
    const peak = span * o.glowPeakAt;
    if (peak > 0 && t < peak) return o.glowOpacity * (t / peak);
    const fall = span - peak;
    if (fall <= 0) return 0;
    return o.glowOpacity * clamp01(1 - (t - peak) / fall);
  }

  function frame(elapsed, options) {
    const o = { ...DEFAULTS, ...(options || {}) };
    const eased = easeOut(o.outDur > 0 ? elapsed / o.outDur : 1);
    return {
      done: elapsed >= o.dur,
      // 文字飞完之后就该真正清空输入框，不必等整段结束 ——
      // 光还在散，但值已经没了，输入不会被挡住。
      textGone: elapsed >= o.outDur,
      mirrorY: -o.outFly * eased,
      mirrorOpacity: 1 - eased,
      mirrorBlur: o.blur * eased,
      glowOpacity: glowEnvelope(elapsed, o)
    };
  }

  // 每个词一条 radial-gradient。圆心取该词的水平中点，
  // 半径按词宽乘 spread —— 长词的光更宽，短词更紧，读起来像"逐词蒸发"。
  // 深色界面下用白色配 screen 混合（浅色界面才是黑色配 multiply）。
  function glowBackground(words, alpha, options) {
    const o = { ...DEFAULTS, ...(options || {}) };
    if (!Array.isArray(words) || !words.length || alpha <= 0) return "";
    return words.map((word) => {
      const width = Math.max(1, Number(word.width) || 0);
      const height = Math.max(1, Number(word.height) || 0);
      const cx = (Number(word.left) || 0) + width / 2;
      const rx = Math.max(14, width * o.glowSpread);
      const ry = Math.max(10, height * o.glowSpread);
      return `radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${cx.toFixed(1)}px 50%,`
        + ` rgba(255,255,255,${alpha.toFixed(3)}) 0%, rgba(255,255,255,0) 70%)`;
    }).join(",");
  }

  // 把一行文本切成词。CJK 没有空格，按连续同类字符切，
  // 否则整句会被当成一个词，光就只剩一大坨、失去"逐词"的层次。
  function splitWords(text) {
    const source = String(text == null ? "" : text);
    const matched = source.match(/[一-鿿぀-ヿ]|[^\s一-鿿぀-ヿ]+/g);
    return matched || [];
  }

  return { DEFAULTS, frame, glowEnvelope, glowBackground, splitWords, easeOut };
});
