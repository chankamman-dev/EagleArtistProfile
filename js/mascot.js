(function initArtistLibraryMascot(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryMascot = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMascot() {
  "use strict";

  // 墨团 · 收藏家。插画源稿见 design/motuan-01。
  //
  // 它不是装饰贴纸，而是界面状态的另一种读法 —— 有东西在等你看时它精神起来，
  // 后台在检查时它跟着忙，你离开久了它就睡着。所以这里的核心是
  // 「给定界面状态，它该是什么心情、该说哪句话」，这部分是纯逻辑，可以脱离浏览器测试。
  // 眨眼、呼吸、弹跳都在 CSS 里；指针跟随与挂载留给调用方。

  const MOODS = ["idle", "perky", "busy", "filing", "stored", "found", "happy", "oops", "sleepy"];
  // 超过这么久没有任何输入就睡着。太短会在用户读一段长文字时睡过去，显得敷衍。
  const SLEEP_AFTER_MS = 90000;

  // 每个空状态和侧栏独立引用渐变，避免隐藏的 SVG 抢占同名 ID。
  let instance = 0;
  function markup() {
    const prefix = "motuan-" + (++instance);
    return `<svg class="mascot__svg" viewBox="0 0 256 256" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${prefix}-ink" x2=".25" y2="1"><stop stop-color="#50505c"/><stop offset=".45" stop-color="#272732"/><stop offset="1" stop-color="#161620"/></linearGradient>
      <linearGradient id="${prefix}-pink" x2=".12" y2="1"><stop stop-color="#ffbbcf"/><stop offset=".45" stop-color="#ff85ab"/><stop offset="1" stop-color="#f45687"/></linearGradient>
      <path id="${prefix}-spark" d="M0-20C3-7 6-4 18 0 6 3 3 6 0 20-3 6-6 3-18 0-6-4-3-7 0-20" fill="#fff9ef"/>
    </defs>
    <g class="mascot__body">
    <path class="mascot__tail" d="M159 207C226 228 247 177 228 158" stroke="#22222d" stroke-width="21" fill="none" stroke-linecap="round"/>
    <path d="M62 213Q49 175 81 126H170Q203 180 184 218Q164 240 80 227Z" fill="url(#${prefix}-ink)"/>
    <g transform="translate(-12 0) rotate(-6 128 113)"><g class="mascot__head">
      <path class="mascot__blob" d="M38 107Q40 83 48 72L49 33Q49 18 62 24L99 43Q126 37 155 43L194 23Q207 17 207 33L208 71Q220 91 219 115C218 153 183 167 128 167S32 151 38 107Z" fill="url(#${prefix}-ink)" stroke="#191923" stroke-width="4"/>
      <path d="M53 62 54 34Q54 25 62 29L98 48Q122 42 154 47Q125 37 99 43L62 24Q49 19 50 34Z" fill="#fff" opacity=".18"/>
      <g class="mascot__eye" fill="#fffaf0">
        <ellipse cx="93" cy="102" rx="17" ry="23"/><ellipse cx="161" cy="102" rx="17" ry="23"/>
        <g class="mascot__face" fill="#171721"><ellipse cx="93" cy="100" rx="9" ry="15"/><ellipse cx="161" cy="100" rx="9" ry="15"/></g>
      </g>
      <path class="mascot__lids" d="M78 102q15 14 30 0m38 0q15 14 30 0" stroke="#fffaf0" stroke-width="7" stroke-linecap="round" fill="none"/>
      <circle class="mascot__mouth-o" cx="127" cy="122" r="8" fill="#fffaf0"/>
      <path class="mascot__mouth" d="M121 118q6 8 12 0" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round"/>
      <path class="mascot__ear" d="M181 41 196 33 196 60 188 57 181 66Z" fill="url(#${prefix}-pink)" stroke="#ffabc3" stroke-width="1.5"/>
    </g></g>
    <g class="mascot__photo"><g transform="rotate(10 116 183)">
      <rect x="69" y="143" width="97" height="84" rx="9" fill="#fffaef" stroke="#e4d9cf" stroke-width="2"/>
      <rect x="76" y="150" width="83" height="60" rx="4" fill="url(#${prefix}-pink)"/>
      <use href="#${prefix}-spark" transform="translate(117 180)"/>
    </g>
    </g>
    <g class="mascot__folder">
      <path fill="url(#${prefix}-pink)" stroke="#d04672" stroke-width="3" d="M42 194Q42 186 53 186H119Q130 186 137 177H180Q191 177 190 189L184 232Q183 240 172 240H60Q49 240 48 231Z"/>
      <use href="#${prefix}-spark" transform="translate(116 212) scale(.72)"/>
    </g>
    <g class="mascot__paws" fill="url(#${prefix}-ink)">
      <rect x="48" y="160" width="44" height="33" rx="17" transform="rotate(22 70 177)"/>
      <rect x="142" y="165" width="49" height="34" rx="17" transform="rotate(-21 166 182)"/>
      <ellipse cx="76" cy="224" rx="22" ry="16"/><ellipse cx="163" cy="224" rx="22" ry="16"/>
    </g>
    </g>
    <g class="mascot__zzz" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M199 57h15l-15 18h15"/><path d="M221 24h20l-20 23h20"/>
    </g>
    <path class="mascot__news" transform="translate(224 60)" d="M0-20C3-7 6-4 18 0 6 3 3 6 0 20-3 6-6 3-18 0-6-4-3-7 0-20"/>
    </svg>`;
  }

  // 优先级：刚发生的事（flash）> 正在进行的事 > 睡着 > 有东西待看 > 平静。
  // 睡着排在「待看」之前是故意的：人不在的时候，它没必要一直精神着催。
  function moodFor(input) {
    const state = input || {};
    if (MOODS.includes(state.flash)) return state.flash;
    if (state.filing) return "filing";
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
      case "filing": return "正在收画…";
      case "stored": return "已收入 Eagle";
      case "found": return "有新作品！";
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
