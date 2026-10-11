(function initArtistLibraryFeedback(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryFeedback = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createFeedback() {
  "use strict";

  const PREFS_KEY = "artistProfile.sound";

  // 音效全部现场合成，不引入音频文件：
  // 省掉资源加载、打包与插件窗口 CSP 的一堆麻烦，几个提示音也不值得为此加资产。
  //
  // 每个音的设计意图：
  //   tap     操作已被接受。要极短，否则连点时会叠成一片糊音。
  //   success 有实质结果（发现新收录、下载完成）。上行两音 = "有东西进来了"。
  //   notice  完成了但没有结果。单音、不上行，避免和 success 混淆。
  //   error   出错。下行 + 方波，与其它三个的正弦音色明确区分。
  const VOICES = {
    tap: { type: "sine", notes: [{ freq: 880, at: 0, dur: 0.035 }], gain: 0.05 },
    success: { type: "sine", notes: [{ freq: 660, at: 0, dur: 0.09 }, { freq: 990, at: 0.075, dur: 0.13 }], gain: 0.07 },
    notice: { type: "sine", notes: [{ freq: 540, at: 0, dur: 0.11 }], gain: 0.06 },
    error: { type: "triangle", notes: [{ freq: 320, at: 0, dur: 0.1 }, { freq: 200, at: 0.085, dur: 0.16 }], gain: 0.08 }
  };

  function readPrefs(storage) {
    try {
      const raw = storage && storage.getItem(PREFS_KEY);
      const value = raw ? JSON.parse(raw) : {};
      return {
        // 资料整理是高频工作，提示音必须由用户主动开启，不能反过来占据注意力。
        enabled: value.enabled === true,
        volume: clamp(value.volume == null ? 0.7 : Number(value.volume), 0, 1)
      };
    } catch (_) {
      return { enabled: false, volume: 0.7 };
    }
  }

  function clamp(value, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return min;
    return Math.min(max, Math.max(min, number));
  }

  // createContext 可注入，测试无需真实 AudioContext。
  function createPlayer(options) {
    const config = options || {};
    const storage = config.storage || null;
    let prefs = readPrefs(storage);
    let context = null;

    function ensureContext() {
      if (context) return context;
      const make = config.createContext
        || (typeof AudioContext === "function" ? () => new AudioContext() : null);
      if (!make) return null;
      try {
        context = make();
      } catch (_) {
        context = null;
      }
      return context;
    }

    function play(name) {
      const voice = VOICES[name];
      if (!voice || !prefs.enabled || prefs.volume <= 0) return false;
      const ctx = ensureContext();
      if (!ctx) return false;
      // 浏览器会在没有用户手势前挂起音频上下文；这里恢复一次即可。
      if (ctx.state === "suspended" && typeof ctx.resume === "function") ctx.resume();
      const now = typeof ctx.currentTime === "number" ? ctx.currentTime : 0;
      for (const note of voice.notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = voice.type;
        osc.frequency.value = note.freq;
        const start = now + note.at;
        const peak = voice.gain * prefs.volume;
        // 必须用斜坡包络：直接设定/归零音量会产生可闻的"啪"声。
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + note.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + note.dur + 0.02);
      }
      return true;
    }

    function setPrefs(next) {
      prefs = {
        enabled: next.enabled == null ? prefs.enabled : next.enabled === true,
        volume: clamp(next.volume == null ? prefs.volume : next.volume, 0, 1)
      };
      try {
        if (storage) storage.setItem(PREFS_KEY, JSON.stringify(prefs));
      } catch (_) { /* 配额满时忽略：音效偏好丢了不影响功能 */ }
      return prefs;
    }

    return { play, setPrefs, getPrefs: () => ({ ...prefs }) };
  }

  return { PREFS_KEY, VOICES, createPlayer, readPrefs };
});
