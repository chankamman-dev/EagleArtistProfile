(function initArtistLibraryMascot(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryMascot = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMascot() {
  "use strict";

  // 吉祥物「墨团」：一只炭色的猫，画成一枚剪影 —— 一个轮廓、两只眼睛、一张嘴，别的都不要。
  //
  // 它不是装饰贴纸，而是界面状态的另一种读法 —— 有东西在等你看时它精神起来，
  // 后台在检查时它跟着忙，你离开久了它就睡着。所以这里的核心是
  // 「给定界面状态，它该是什么心情、该说哪句话」，这部分是纯逻辑，可以脱离浏览器测试。
  // 眨眼、呼吸、弹跳都在 CSS 里；指针跟随与挂载留给调用方。

  const MOODS = ["idle", "perky", "busy", "happy", "oops", "sleepy"];
  // 超过这么久没有任何输入就睡着。太短会在用户读一段长文字时睡过去，显得敷衍。
  const SLEEP_AFTER_MS = 90000;

  // 脸部各部件单独成组：表情全靠 CSS 按 data-mood 切换，不需要换图。
  // 耳朵与身体同色并用圆头描边磨掉尖角，三块叠起来读作一个整体轮廓。
  function markup() {
    return `<svg class="mascot__svg" viewBox="0 0 120 100" aria-hidden="true" focusable="false">`
      + `<path class="mascot__tail" d="M99 86c12 0 15-15 7-20"/>`
      + `<g class="mascot__body">`
      + `<path class="mascot__ear mascot__ear--left" d="M31 54 36 32 52 45Z"/>`
      + `<path class="mascot__ear mascot__ear--right" d="M89 54 84 32 68 45Z"/>`
      + `<path class="mascot__blob" d="M14 78C14 55 32 41 60 41s46 14 46 37c0 13-11 16-46 16S14 91 14 78Z"/>`
      + `<g class="mascot__face">`
      + `<circle class="mascot__eye" cx="47" cy="67" r="3.2"/>`
      + `<circle class="mascot__eye" cx="73" cy="67" r="3.2"/>`
      + `<path class="mascot__mouth" d="M55.5 75q2.25 3 4.5 0q2.25 3 4.5 0"/>`
      + `<circle class="mascot__mouth-o" cx="60" cy="77" r="2.4"/>`
      + `</g>`
      + `</g>`
      + `<g class="mascot__zzz">`
      + `<path d="M97 30h7l-7 8h7"/>`
      + `<path d="M108 17h5l-5 6h5"/>`
      + `</g>`
      + `</svg>`;
  }

  // 优先级：刚发生的事（flash）> 正在进行的事 > 睡着 > 有东西待看 > 平静。
  // 睡着排在「待看」之前是故意的：人不在的时候，它没必要一直精神着催。
  function moodFor(input) {
    const state = input || {};
    if (MOODS.includes(state.flash)) return state.flash;
    if (state.busy) return "busy";
    if (Number(state.idleMs) >= SLEEP_AFTER_MS) return "sleepy";
    if (Number(state.pending) > 0) return "perky";
    return "idle";
  }

  function lineFor(mood, pending) {
    const count = Math.max(0, Math.floor(Number(pending) || 0));
    switch (mood) {
      case "perky": return `有 ${count} 条在等你看`;
      case "busy": return "正在检查…";
      case "happy": return "搞定";
      case "oops": return "出了点状况";
      case "sleepy": return "呼……";
      default: return "都整理好了";
    }
  }

  // 眼睛看向指针：方向取自指针相对它的位置，幅度封顶。
  // 离得越远越接近上限，贴近时几乎不动 —— 否则指针在它身上晃一下眼珠就乱飞。
  function lookOffset(dx, dy, max) {
    const limit = Number.isFinite(max) ? max : 3;
    const x = Number(dx) || 0;
    const y = Number(dy) || 0;
    const distance = Math.hypot(x, y);
    if (!distance) return { x: 0, y: 0 };
    const reach = limit * Math.min(1, distance / 240);
    return {
      x: Math.round(x / distance * reach * 100) / 100,
      y: Math.round(y / distance * reach * 100) / 100
    };
  }

  return { MOODS, SLEEP_AFTER_MS, markup, moodFor, lineFor, lookOffset };
});
