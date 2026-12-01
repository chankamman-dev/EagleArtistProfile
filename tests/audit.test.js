const assert = require("assert");
const audit = require("../js/audit.js");

function test(name, fn) {
  try { fn(); console.log(`✓ ${name}`); }
  catch (error) { console.error(`✗ ${name}`); throw error; }
}

const items = [
  { id: "1", name: "10148208,naruto_maki_(naruto05),original,unknown", fileURL: "file:///1.jpg" },
  { id: "2", name: "10148209,naruto_maki_(naruto05),work,role", fileURL: "file:///2.jpg" },
  { id: "3", name: "普通文件名", fileURL: "file:///3.jpg" }
];

test("能从 Grabber 文件名中提取画师段", () => {
  assert.deepStrictEqual(audit.itemArtistTags(items[0]), ["naruto_maki_(naruto05)"]);
  assert.deepStrictEqual(audit.itemArtistTags({ name: "普通文件名" }), []);
});

test("画师标签按素材出现频率排序并计算可信度", () => {
  const ranked = audit.rankArtistTags(items);
  assert.strictEqual(ranked[0].tag, "naruto_maki_(naruto05)");
  assert.strictEqual(ranked[0].count, 2);
  assert.strictEqual(ranked[0].confidence, 1);
});

test("文件夹说明里的主页只生成缺失连接建议", () => {
  const result = audit.auditProfile({
    id: "a", folderIds: ["f"], displayName: "鸣门卷33",
    identities: [{ platform: "x", profileUrl: "https://x.com/existing" }]
  }, [{
    id: "f", name: "鸣门卷33",
    description: "https://x.com/existing\nhttps://www.pixiv.net/users/123"
  }], items);
  const identities = result.suggestions.filter((entry) => entry.kind === "identity");
  assert.strictEqual(identities.length, 1);
  assert.strictEqual(identities[0].value.platform, "pixiv");
});

test("可靠文件名候选会生成别名与 Danbooru 验证动作", () => {
  const result = audit.auditProfile({
    id: "a", folderIds: ["f"], displayName: "鸣门卷33"
  }, [{ id: "f", name: "鸣门卷33", description: "" }], items);
  assert.ok(result.suggestions.some((entry) => entry.kind === "alias" && entry.value === "naruto_maki_(naruto05)"));
  assert.ok(result.suggestions.some((entry) => entry.kind === "danbooru" && entry.value === "naruto_maki_(naruto05)"));
});

test("并列画师标签不会按字母顺序误判主画师", () => {
  const ambiguous = [
    { id: "1", name: "10148208,artist_a+artist_b,work", fileURL: "file:///1.jpg" },
    { id: "2", name: "10148209,artist_a+artist_b,work", fileURL: "file:///2.jpg" }
  ];
  const result = audit.auditProfile({ id: "a", folderIds: ["f"], displayName: "A" },
    [{ id: "f", name: "A", description: "" }], ambiguous);
  assert.strictEqual(result.suggestions.some((entry) => entry.kind === "alias"), false);
  assert.strictEqual(result.suggestions.some((entry) => entry.kind === "danbooru"), false);
  assert.ok(result.gaps.some((entry) => entry.kind === "danbooru"));
});

test("已有 Danbooru 绑定时不再建议重复验证", () => {
  const result = audit.auditProfile({
    id: "a", folderIds: ["f"], displayName: "鸣门卷33",
    identities: [{ platform: "danbooru", externalId: "1", canonicalName: "naruto_maki_(naruto05)" }]
  }, [{ id: "f", name: "鸣门卷33", description: "" }], items);
  assert.strictEqual(result.suggestions.some((entry) => entry.kind === "danbooru"), false);
});

test("已确认的忽略建议会在重新审计时保持过滤", () => {
  const first = audit.auditProfile({ id: "a", folderIds: ["f"], displayName: "A" },
    [{ id: "f", name: "A", description: "" }], items);
  const ignored = first.suggestions.find((entry) => entry.kind === "alias");
  assert.ok(ignored);
  const second = audit.auditProfile({ id: "a", folderIds: ["f"], displayName: "A",
    ignoredSuggestions: [ignored.id] }, [{ id: "f", name: "A", description: "" }], items);
  assert.strictEqual(second.suggestions.some((entry) => entry.id === ignored.id), false);
});

test("没有头像时仅提供需人工确认的代表图候选", () => {
  const result = audit.auditProfile({ id: "a", folderIds: ["f"], displayName: "A" },
    [{ id: "f", name: "A", description: "" }], items);
  const avatar = result.suggestions.find((entry) => entry.kind === "avatar");
  assert.ok(avatar);
  assert.strictEqual(avatar.itemId, "1");
  assert.ok(avatar.evidence.includes("主动确认"));
});

test("审计汇总不产生额外持久化实体", () => {
  const results = [
    { scannedItems: 3, suggestions: [{}, {}], gaps: [{}] },
    { scannedItems: 4, suggestions: [], gaps: [{}, {}] }
  ];
  assert.deepStrictEqual(audit.summarize(results), {
    profiles: 2, actionableProfiles: 1, suggestions: 2, gaps: 3, scannedItems: 7
  });
});

console.log("audit tests passed");
