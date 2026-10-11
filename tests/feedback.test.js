const assert = require("assert");
const feedback = require("../js/feedback.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

// 假的 AudioContext：记录被排程的振荡器与增益操作，
// 不需要真实音频设备就能验证调度逻辑。
function fakeContext(initialState) {
  const oscillators = [];
  const ramps = [];
  const context = {
    state: initialState || "running",
    currentTime: 10,
    resumed: 0,
    resume() { this.resumed += 1; this.state = "running"; },
    createOscillator() {
      const osc = { type: "", frequency: { value: 0 }, startedAt: null, stoppedAt: null,
        connect() {}, start(at) { osc.startedAt = at; }, stop(at) { osc.stoppedAt = at; } };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      return {
        gain: {
          setValueAtTime(value, at) { ramps.push({ kind: "set", value, at }); },
          exponentialRampToValueAtTime(value, at) { ramps.push({ kind: "ramp", value, at }); }
        },
        connect() {}
      };
    },
    destination: {}
  };
  return { context, oscillators, ramps };
}

function memoryStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    dump: () => Object.fromEntries(map)
  };
}

test("每个音按自己的音符表排程，不同事件听感不同", () => {
  const fake = fakeContext();
  const player = feedback.createPlayer({ createContext: () => fake.context });
  player.setPrefs({ enabled: true });

  assert.strictEqual(player.play("tap"), true);
  assert.strictEqual(fake.oscillators.length, 1, "tap 是单音，长了连点会糊成一片");

  player.play("success");
  // success 是上行两音：第二个音必须比第一个高，才读得出"有东西进来了"
  const [first, second] = fake.oscillators.slice(1);
  assert.ok(second.frequency.value > first.frequency.value, "success 必须是上行");
  assert.ok(second.startedAt > first.startedAt, "两音要错开，不能同时响");

  // notice 与 success 必须能听出区别，否则"没有新收录"和"发现新收录"没差
  const before = fake.oscillators.length;
  player.play("notice");
  assert.strictEqual(fake.oscillators.length - before, 1, "notice 是单音，与上行的 success 区分开");
});

test("音量包络用斜坡，不直接设定终值", () => {
  const fake = fakeContext();
  const player = feedback.createPlayer({ createContext: () => fake.context });
  player.setPrefs({ enabled: true });
  player.play("tap");
  // 直接把增益设为 0 或峰值会产生可闻的"啪"声，必须走 exponentialRamp
  assert.ok(fake.ramps.some((entry) => entry.kind === "ramp"), "必须有斜坡");
  const sets = fake.ramps.filter((entry) => entry.kind === "set");
  assert.ok(sets.every((entry) => entry.value < 0.01), "起始值应接近 0，而非直接给峰值");
});

test("关闭后不再发声，且偏好会写入存储", () => {
  const fake = fakeContext();
  const storage = memoryStorage();
  const player = feedback.createPlayer({ createContext: () => fake.context, storage });

  player.setPrefs({ enabled: false });
  assert.strictEqual(player.play("success"), false);
  assert.strictEqual(fake.oscillators.length, 0, "关闭状态下不应排程任何音");
  assert.match(storage.dump()[feedback.PREFS_KEY], /"enabled":false/);

  player.setPrefs({ enabled: true });
  assert.strictEqual(player.play("success"), true);
});

test("音量为 0 等同静音", () => {
  const fake = fakeContext();
  const player = feedback.createPlayer({ createContext: () => fake.context });
  player.setPrefs({ enabled: true, volume: 0 });
  assert.strictEqual(player.play("tap"), false);
  assert.strictEqual(fake.oscillators.length, 0);
});

test("上下文被浏览器挂起时会先恢复", () => {
  const fake = fakeContext("suspended");
  const player = feedback.createPlayer({ createContext: () => fake.context });
  player.setPrefs({ enabled: true });
  player.play("tap");
  assert.strictEqual(fake.context.resumed, 1, "没有用户手势前上下文是挂起的，必须 resume");
});

test("没有 AudioContext 的环境下静默降级，不抛错", () => {
  const player = feedback.createPlayer({ createContext: () => { throw new Error("不支持"); } });
  assert.strictEqual(player.play("tap"), false);
});

test("未知音名不发声", () => {
  const fake = fakeContext();
  const player = feedback.createPlayer({ createContext: () => fake.context });
  assert.strictEqual(player.play("不存在的音"), false);
  assert.strictEqual(fake.oscillators.length, 0);
});

test("存储损坏时回落到默认值，不影响功能", () => {
  const storage = memoryStorage({ [feedback.PREFS_KEY]: "{坏掉的 JSON" });
  const prefs = feedback.readPrefs(storage);
  assert.strictEqual(prefs.enabled, false);
  assert.ok(prefs.volume > 0 && prefs.volume <= 1);
});

test("初次使用默认静音，用户开启后才播放", () => {
  const fake = fakeContext();
  const player = feedback.createPlayer({ createContext: () => fake.context, storage: memoryStorage() });
  assert.strictEqual(player.getPrefs().enabled, false);
  assert.strictEqual(player.play("tap"), false);
  player.setPrefs({ enabled: true });
  assert.strictEqual(player.play("tap"), true);
});

console.log("feedback tests passed");
