const assert = require("assert");
const mascot = require("../js/mascot.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

test("刚发生的事压过一切：报错时哪怕正在检查也先露出惊讶", () => {
  assert.strictEqual(mascot.moodFor({ flash: "oops", busy: true, pending: 5 }), "oops");
  assert.strictEqual(mascot.moodFor({ flash: "happy", idleMs: 999999 }), "happy");
});

test("未知的 flash 不会被当成心情", () => {
  assert.strictEqual(mascot.moodFor({ flash: "dancing", pending: 2 }), "perky");
});

test("正在检查时跟着忙，即使人已经离开很久", () => {
  assert.strictEqual(mascot.moodFor({ busy: true, idleMs: mascot.SLEEP_AFTER_MS * 2 }), "busy");
});

test("人不在时睡着，不会因为有待看内容一直催", () => {
  assert.strictEqual(mascot.moodFor({ pending: 24, idleMs: mascot.SLEEP_AFTER_MS }), "sleepy");
  assert.strictEqual(mascot.moodFor({ pending: 24, idleMs: mascot.SLEEP_AFTER_MS - 1 }), "perky");
});

test("没有待看内容时保持平静", () => {
  assert.strictEqual(mascot.moodFor({ pending: 0, idleMs: 0 }), "idle");
  assert.strictEqual(mascot.moodFor(), "idle");
});

test("每种心情都有一句话，待看数量会写进去", () => {
  for (const mood of mascot.MOODS) assert.ok(mascot.lineFor(mood, 3).length > 0);
  assert.strictEqual(mascot.lineFor("perky", 24), "有 24 条在等你看");
  assert.strictEqual(mascot.lineFor("perky", "abc"), "有 0 条在等你看");
});

test("视线不超过上限，方向与指针一致", () => {
  const far = mascot.lookOffset(1000, 0, 3);
  assert.deepStrictEqual(far, { x: 3, y: 0 });
  const diagonal = mascot.lookOffset(-600, -600, 3);
  assert.ok(diagonal.x < 0 && diagonal.y < 0);
  assert.ok(Math.hypot(diagonal.x, diagonal.y) <= 3.01);
});

test("指针贴近时眼睛几乎不动，正中时不动", () => {
  const near = mascot.lookOffset(12, 0, 3);
  assert.ok(near.x > 0 && near.x < 0.5);
  assert.deepStrictEqual(mascot.lookOffset(0, 0, 3), { x: 0, y: 0 });
});

test("图形里包含表情要用到的全部部件", () => {
  const svg = mascot.markup();
  for (const part of ["mascot__blob", "mascot__ear", "mascot__tail", "mascot__eye", "mascot__mouth", "mascot__mouth-o", "mascot__zzz"]) {
    assert.ok(svg.includes(part), part);
  }
  assert.ok(svg.includes('aria-hidden="true"'));
});

test("收画优先于检查，入库和新收录分别反馈", () => {
  assert.strictEqual(mascot.moodFor({ filing: true, busy: true, pending: 2 }), "filing");
  assert.strictEqual(mascot.moodFor({ filing: true, flash: "oops" }), "oops");
  assert.strictEqual(mascot.moodFor({ flash: "stored" }), "stored");
  assert.strictEqual(mascot.moodFor({ flash: "found" }), "found");
  assert.notStrictEqual(mascot.lineFor("stored"), mascot.lineFor("found"));
});

test("同页多只墨团不会共享或丢失 SVG 引用", () => {
  const ids = new Set();
  for (const svg of [mascot.markup(), mascot.markup()]) {
    const local = Array.from(svg.matchAll(/id="([^"]+)"/g), match => match[1]);
    assert.ok(local.length >= 3);
    for (const id of local) {
      assert.ok(!ids.has(id));
      ids.add(id);
    }
    for (const match of svg.matchAll(/#(motuan-[\w-]+)/g)) assert.ok(local.includes(match[1]));
    assert.ok(svg.includes("mascot__photo") && svg.includes("mascot__folder"));
  }
});

console.log("mascot tests passed");
