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

const artist = { id:"a", displayName:"画师甲", folderIds:["owned"], aliases:["A Bee"],
  identities:[{ platform:"danbooru", externalId:"25", canonicalName:"art_a", aliases:["甲别名"],
    associatedUrls:["https://twitter.com/artist_A", "https://pixiv.net/users/77"] }] };

test("匹配别名、画师标签和同一 X 账号，排除已关联文件夹", () => {
  const result = audit.matchFolders([artist], [
    {id:"1",name:"Ａ_bee"}, {id:"2",name:"art_a"},
    {id:"3",name:"插图",description:"https://x.com/Artist_A/"},
    {id:"owned",name:"art_a"}
  ]);
  assert.deepStrictEqual(result.get("a").map(s=>s.value), ["1","2","3"]);
});

test("同名或链接冲突时不推荐关联", () => {
  const result = audit.matchFolders([artist,{id:"b", displayName:"B", aliases:["A Bee"]}], [
    {id:"1",name:"a bee"}, {id:"2",name:"B",description:"https://x.com/artist_a"},
    {id:"3",name:"art_a",description:"https://x.com/other"}
  ]);
  assert.strictEqual(result.size, 0);
});

test("忽略作品、登录和伪装主页，归一化公开账号", () => {
  for (const url of ["https://x.com/a/status/1","https://x.com/login","https://notwitter.com/a","https://x.com@evil.com/a","https://pixiv.net/artworks/77"]) {
    assert.strictEqual(audit.account(url), null);
  }
  assert.strictEqual(audit.account("https://twitter.com/ART_A?s=20"), "https://x.com/art_a");
});

test("确认的 Danbooru 身份提供可复查的别名和社媒建议，忽略关联可持久化", () => {
  const matches = audit.matchFolders([artist], [{id:"2",name:"art_a"}]);
  const result = audit.auditProfile({...artist,ignoredSuggestions:["folder:2"]}, [], [], matches);
  assert.ok(result.suggestions.some(s=>s.value==="甲别名"));
  assert.ok(result.suggestions.some(s=>s.value.profileUrl==="https://x.com/artist_a"));
  assert.ok(!result.suggestions.some(s=>s.kind==="folder"));
});

test("冲突的关联账号不自动选头像，显式绑定优先", () => {
  const dan = {...artist.identities[0], associatedUrls:["https://x.com/a","https://x.com/b"]};
  assert.deepStrictEqual(audit.publicSources({identities:[dan]}), []);
  const profile = {identities:[dan,{status:"confirmed",profileUrl:"https://twitter.com/c"}]};
  assert.deepStrictEqual(audit.publicSources(profile).map(s=>s.profileUrl), ["https://x.com/c"]);
});

test("同一账号的 Twitter 与 X 链接不重复补全，冲突账号只提示核对", () => {
  const profile = {id:"test", identities:[{platform:"x",profileUrl:"https://x.com/abc"}]};
  const result = audit.auditProfile(profile,[{description:"https://twitter.com/Abc\nhttps://x.com/other"}],[]);
  assert.ok(!result.suggestions.some(s=>s.kind==="identity"));
  assert.ok(result.gaps.some(s=>s.kind==="conflict"));
});

console.log("audit tests passed");
