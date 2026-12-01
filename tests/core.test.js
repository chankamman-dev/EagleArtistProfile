const assert = require("assert");
const core = require("../js/core.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

test("别名会清理、去重并保持原顺序", () => {
  assert.deepStrictEqual(
    core.normalizeAliases("鸣门卷33, naruto_maki_\nNARUTO_MAKI_；naruto05"),
    ["鸣门卷33", "naruto_maki_", "naruto05"]
  );
});

test("主页网址补全协议并拒绝非 http 协议", () => {
  assert.strictEqual(core.normalizeUrl("www.weibo.com/n/example"), "https://www.weibo.com/n/example");
  assert.strictEqual(core.normalizeUrl("javascript:alert(1)"), "");
  assert.strictEqual(core.normalizeUrl("file:///tmp/a"), "");
});

test("旧版主页链接会迁移成带来源的平台身份", () => {
  const profile = core.createProfile({
    folderId: "folder-1",
    displayName: "画师 A",
    links: [
      { label: "X", url: "https://x.com/artist_a" },
      { label: "Danbooru", url: "https://danbooru.donmai.us/artists/123" }
    ]
  });
  assert.strictEqual(profile.version, 2);
  assert.strictEqual(profile.folderIds[0], "folder-1");
  assert.strictEqual(profile.identities[0].platform, "x");
  assert.strictEqual(profile.identities[0].provenance, "legacy-link");
  assert.strictEqual(profile.identities[1].platform, "website");
  assert.strictEqual(profile.identities[1].label, "Danbooru");
});

test("Danbooru 身份保留规范标签、外部 ID、来源与游标", () => {
  const identity = core.normalizeIdentity({
    platform: "danbooru",
    externalId: 181844,
    canonicalName: "tesin_(7aehyun)",
    aliases: ["Tesin", "7aehyun"],
    provenance: "danbooru-api",
    lastSeenPostId: 11740486
  });
  assert.strictEqual(identity.externalId, "181844");
  assert.strictEqual(identity.canonicalName, "tesin_(7aehyun)");
  assert.deepStrictEqual(identity.aliases, ["Tesin", "7aehyun"]);
  assert.strictEqual(identity.lastSeenPostId, "11740486");
});

test("Danbooru 标签不会自动进入画师全局别名", () => {
  const profile = core.createProfile({
    displayName: "Tesin",
    identities: [{
      platform: "danbooru",
      canonicalName: "tesin_(7aehyun)",
      aliases: ["06Tesin"],
      externalId: "181844"
    }]
  });
  assert.deepStrictEqual(profile.aliases, []);
  assert.deepStrictEqual(profile.identities[0].aliases, ["06Tesin"]);
});

test("旧档案会获得稳定的卡片外观默认值", () => {
  const profile = core.createProfile({ displayName: "A" });
  assert.deepStrictEqual(profile.cardAppearance, {
    image: null,
    fitMode: "cover",
    zoom: 1,
    offsetX: 0,
    offsetY: 0
  });
});

test("卡片外观会保留自定义背景并约束异常显示参数", () => {
  const profile = core.createProfile({
    cardAppearance: {
      image: { type: "eagle-item", dataUrl: "data:image/webp;base64,AA==", itemId: "item-1" },
      zoom: 9,
      positionX: -20,
      positionY: 130,
      fitMode: "invalid"
    }
  });
  assert.strictEqual(profile.cardAppearance.image.itemId, "item-1");
  assert.strictEqual(profile.cardAppearance.zoom, 3);
  assert.strictEqual(profile.cardAppearance.offsetX, 28);
  assert.strictEqual(profile.cardAppearance.offsetY, -32);
  assert.strictEqual(profile.cardAppearance.fitMode, "cover");
  assert.strictEqual("gradientStrength" in profile.cardAppearance, false);
});

test("新位移模型使用中心零点并约束到正负百分之百", () => {
  const appearance = core.normalizeCardAppearance({ offsetX: -180, offsetY: 140 });
  assert.strictEqual(appearance.offsetX, -100);
  assert.strictEqual(appearance.offsetY, 100);
  assert.strictEqual("positionX" in appearance, false);
});

test("Library 卡片主题会约束透明度、角度与三个渐变色标", () => {
  const theme = core.normalizeCardTheme({
    imageOpacity: 200,
    gradientAngle: -20,
    gradientStops: [
      { position: 90, color: "#ABCDEF", opacity: 120 },
      { position: -2, color: "red", opacity: 40 },
      { position: 50, color: "#000000", opacity: -5 }
    ]
  });
  assert.strictEqual(theme.imageOpacity, 100);
  assert.strictEqual(theme.gradientAngle, 0);
  assert.deepStrictEqual(theme.gradientStops.map((stop) => stop.position), [0, 50, 90]);
  assert.strictEqual(theme.gradientStops[0].color, core.SCRIM_COLOR, "非法颜色回落到默认遮罩色");
  assert.strictEqual(theme.gradientStops[2].color, "#abcdef");
});

// 遮罩色必须与卡片表面同源。这两个旧值是历史上的面板色，
// 表面换成中性灰之后，存量数据里的遮罩会明显偏蓝绿。
test("历史遮罩色迁移到当前表面色，用户自选的颜色不动", () => {
  const migrated = core.normalizeCardTheme({
    gradientStops: [
      { position: 0, color: "#151b1f", opacity: 100 },
      { position: 50, color: "#11171B", opacity: 60 },
      { position: 100, color: "#3a2f55", opacity: 0 }
    ]
  });
  assert.strictEqual(migrated.gradientStops[0].color, core.SCRIM_COLOR);
  assert.strictEqual(migrated.gradientStops[1].color, core.SCRIM_COLOR, "大小写不同也要认出来");
  assert.strictEqual(migrated.gradientStops[2].color, "#3a2f55", "用户自选的颜色不得被改写");
  // 位置与不透明度属于用户的构图选择，迁移不能碰
  assert.deepStrictEqual(migrated.gradientStops.map((s) => s.position), [0, 50, 100]);
  assert.deepStrictEqual(migrated.gradientStops.map((s) => s.opacity), [100, 60, 0]);
});

test("默认主题让作品发声：插画接近全亮，遮罩只覆盖左侧", () => {
  const d = core.normalizeCardTheme();
  assert.ok(d.imageOpacity >= 90, `插画默认不该被压暗，实际 ${d.imageOpacity}`);
  assert.strictEqual(d.gradientStops[2].opacity, 0);
  assert.ok(d.gradientStops[2].position <= 70, "遮罩须在 70% 前收干净，右侧留给插画");
});

test("原生摘要只包含客观身份字段与自由备注", () => {
  const description = core.buildDescription({
    displayName: "鸣门卷33",
    aliases: ["naruto_maki_", "naruto05"],
    identities: [{ platform: "weibo", label: "微博", profileUrl: "https://weibo.com/n/example" }],
    note: "原有备注"
  });
  assert.ok(description.includes("名称：鸣门卷33"));
  assert.ok(description.includes("别名：naruto_maki_ / naruto05"));
  assert.ok(description.includes("微博：https://weibo.com/n/example"));
  assert.ok(!description.includes("建模用途"));
  assert.ok(!description.includes("适合参考"));
  assert.ok(!description.includes("内容倾向"));
});

test("图片可从所属子文件夹向上找到画师档案", () => {
  const profile = core.createProfile({ folderIds: ["artist"], displayName: "A" });
  const result = core.profileForItem(
    { folders: ["child"] },
    [{ id: "child", parent: "artist" }, { id: "artist", parent: "" }],
    [profile]
  );
  assert.strictEqual(result.id, profile.id);
});

test("搜索覆盖名称、别名、账号、外部 ID 与平台链接", () => {
  const profile = core.createProfile({
    displayName: "鸣门卷33",
    aliases: ["naruto_maki_"],
    identities: [{
      platform: "x",
      profileUrl: "https://x.com/naruto05",
      handle: "naruto05",
      externalId: "12345"
    }]
  });
  assert.strictEqual(core.matchProfile(profile, "naruto05"), true);
  assert.strictEqual(core.matchProfile(profile, "12345"), true);
  assert.strictEqual(core.matchProfile(profile, "不存在"), false);
});

test("合并更新时保留用户的已读和已导入状态", () => {
  const existing = [{ id: "danbooru:1", platform: "danbooru", externalId: "1", seen: true, savedToEagle: true }];
  const incoming = [{ id: "danbooru:1", platform: "danbooru", externalId: "1", title: "刷新标题" }];
  const merged = core.mergeUpdates(existing, incoming);
  assert.strictEqual(merged[0].seen, true);
  assert.strictEqual(merged[0].savedToEagle, true);
  assert.strictEqual(merged[0].title, "刷新标题");
});

// 回归：Eagle 的文件夹描述是富文本。旧实现直接用 /https?:\/\/[^\s]+/ 扫 HTML，
// 会把结尾的引号与 </a> 一起吃进地址，一条链接裂成 ...%22 和 ...%3C/a%3E 两条坏链，
// 再经 syncDescription 写回 Eagle —— 已真实损坏过用户库里的文件夹描述。
test("锚点描述只产出一条干净链接，不再吃进引号与闭合标签", () => {
  const raw = '<a href="https://danbooru.donmai.us/posts?tags=loundraw&z=5" target="_blank">https://danbooru.donmai.us/posts?tags=loundraw&z=5</a>';
  const parsed = core.extractLinksFromText(raw);
  assert.strictEqual(parsed.links.length, 1);
  assert.strictEqual(parsed.links[0].url, "https://danbooru.donmai.us/posts?tags=loundraw&z=5");
  assert.ok(!/%22|%3C/i.test(parsed.links[0].url));
  assert.strictEqual(parsed.note, "");
});

test("多条锚点分别归属平台，锚点残渣不会落进备注", () => {
  const raw = [
    "mimulishizi",
    '<a href="https://danbooru.donmai.us/posts?tags=mimulishizi" target="_blank">https://danbooru.donmai.us/posts?tags=mimulishizi</a>',
    '<a href="https://space.bilibili.com/2709048" target="_blank">https://space.bilibili.com/2709048</a>',
    '<a href="https://www.weibo.com/u/6346195840" target="_blank">https://www.weibo.com/u/6346195840</a>'
  ].join("\n");
  const parsed = core.extractLinksFromText(raw);
  assert.deepStrictEqual(parsed.links.map((link) => core.platformForUrl(link.url)),
    ["danbooru", "bilibili", "weibo"]);
  assert.strictEqual(parsed.note, "mimulishizi");
  assert.ok(!parsed.note.includes("<a"));
});

test("HTML 实体会先解码再识别链接", () => {
  const parsed = core.extractLinksFromText('<a href="https://danbooru.donmai.us/posts?tags=a&amp;z=5">x</a>');
  assert.strictEqual(parsed.links.length, 1);
  assert.strictEqual(parsed.links[0].url, "https://danbooru.donmai.us/posts?tags=a&z=5");
});

test("裸链接结尾的成对右括号不会被剥掉", () => {
  const parsed = core.extractLinksFromText("https://danbooru.donmai.us/posts?tags=tesin_(7aehyun)");
  assert.strictEqual(parsed.links[0].url, "https://danbooru.donmai.us/posts?tags=tesin_(7aehyun)");
  const trailing = core.extractLinksFromText("参考 https://example.com/a）。");
  assert.strictEqual(trailing.links[0].url, "https://example.com/a");
});

test("已被旧版写坏的锚点残渣不会产生链接或备注", () => {
  const parsed = core.extractLinksFromText('<a href=" target="_blank">');
  assert.strictEqual(parsed.links.length, 0);
  assert.strictEqual(parsed.note, "");
});

// 回归：eagle.folder.getAll() 返回的是树。旧代码当扁平数组用，
// 只能看到顶层文件夹，而画师文件夹几乎都是子节点 ——
// 于是每张卡片都显示"文件夹不可用"，子文件夹里的图片也回溯不到画师。
const folderTree = [
  {
    id: "top-artists",
    name: "画师",
    parent: null,
    children: [
      { id: "artist-tesin", name: "tesin", parent: "top-artists", children: [] },
      {
        id: "artist-wada",
        name: "wada_arco",
        parent: "top-artists",
        children: [{ id: "album-1", name: "画集", parent: "artist-wada", children: [] }]
      }
    ]
  },
  { id: "top-study", name: "学习", parent: null, children: [] }
];

test("文件夹树会被摊平，且保持 Eagle 原对象引用", () => {
  const flat = core.flattenFolders(folderTree);
  assert.deepStrictEqual(flat.map((folder) => folder.id),
    ["top-artists", "artist-tesin", "artist-wada", "album-1", "top-study"]);
  // 必须是同一个对象引用，否则 folder.open() / folder.save() 会失效
  assert.strictEqual(flat[1], folderTree[0].children[0]);
});

test("层级深度单独计算，不写回文件夹对象", () => {
  const depths = core.folderDepths(folderTree);
  assert.strictEqual(depths.get("top-artists"), 0);
  assert.strictEqual(depths.get("artist-tesin"), 1);
  assert.strictEqual(depths.get("album-1"), 2);
  assert.strictEqual("depth" in folderTree[0], false, "不应污染 Eagle 的原生实例");
});

test("画师子文件夹里的图片能沿父级回溯到档案（树结构直接传入也可）", () => {
  const profiles = [{ version: 2, id: "a1", displayName: "wada_arco", folderIds: ["artist-wada"] }];
  const hit = core.profileForItem({ folders: ["album-1"] }, folderTree, profiles);
  assert.ok(hit, "三层嵌套必须能回溯");
  assert.strictEqual(hit.displayName, "wada_arco");
});

// ---- 卡片视觉规则 ----

// 这条规则的价值在于「沉默」：改动前每张卡都无条件显示检查状态，
// 33 张里 31 张是同一句，占满底部整行却零信息量，还压在插画上难以辨认。
test("卡片状态只在久未检查时出现，正常与从未检查都保持沉默", () => {
  const now = Date.UTC(2026, 6, 28);
  const day = 24 * 60 * 60 * 1000;
  const withCheck = (at) => ({
    version: 2, id: "a1", displayName: "x",
    identities: [{ platform: "danbooru", profileUrl: "https://danbooru.donmai.us/artists/1", lastCheckedAt: at }]
  });

  assert.strictEqual(core.cardStatusLevel(withCheck(now - 3 * day), now), "", "刚查过 —— 不该出声");
  assert.strictEqual(core.cardStatusLevel(withCheck(now - 45 * day), now), "stale", "超过 30 天才值得提示");
  // 从未检查是这个库的常态（33 位画师目前全都没查过），不能每张都喊
  assert.strictEqual(core.cardStatusLevel(withCheck(0), now), "");
  // 没绑定任何来源时，「检查」这件事根本不适用
  assert.strictEqual(core.cardStatusLevel({ version: 2, id: "a2", displayName: "x" }, now), "");
});

test("多个来源取最近一次检查，只要有一个是新的就算新", () => {
  const now = Date.UTC(2026, 6, 28);
  const day = 24 * 60 * 60 * 1000;
  const profile = {
    version: 2, id: "a1", displayName: "x",
    identities: [
      { platform: "x", profileUrl: "https://x.com/a", lastCheckedAt: now - 90 * day },
      { platform: "danbooru", profileUrl: "https://danbooru.donmai.us/artists/1", lastCheckedAt: now - 2 * day }
    ]
  };
  assert.strictEqual(core.lastCheckedAt(profile), now - 2 * day);
  assert.strictEqual(core.cardStatusLevel(profile, now), "");
});

test("首字头像色相由名字决定：同名同色、异名异色", () => {
  assert.strictEqual(core.avatarHue("wada_arco"), core.avatarHue("wada_arco"),
    "同名必须稳定，否则每次渲染都换颜色");
  assert.notStrictEqual(core.avatarHue("wada_arco"), core.avatarHue("tesin"));
  const hue = core.avatarHue("よむ");
  assert.ok(hue >= 0 && hue < 360, `色相必须落在 [0,360)，实际 ${hue}`);
  // 未命名档案是允许的，不能抛错
  assert.strictEqual(core.avatarHue(""), 0);
});

// 卡片只显示前两个来源，其余折进「···」。去重规则决定了哪些会被折起来，
// 错了会让同一平台的多个账号白占格子、或把几个不同的个人站合并成一个。
test("来源按平台去重，自定义主页按标签名区分", () => {
  const kept = core.dedupeIdentities({
    version: 2, id: "a1", displayName: "x",
    identities: [
      { platform: "x", profileUrl: "https://x.com/main" },
      { platform: "x", profileUrl: "https://x.com/alt" },
      { platform: "danbooru", profileUrl: "https://danbooru.donmai.us/artists/1" },
      { platform: "website", label: "个人站", profileUrl: "https://a.example" },
      { platform: "website", label: "作品集", profileUrl: "https://b.example" },
      { platform: "website", label: "个人站", profileUrl: "https://c.example" }
    ]
  });
  assert.deepStrictEqual(
    kept.map((entry) => entry.profileUrl),
    // normalizeUrl 会给无路径的地址补上结尾斜杠
    ["https://x.com/main", "https://danbooru.donmai.us/artists/1",
      "https://a.example/", "https://b.example/"],
    "同平台只留第一个；两个不同标签的主页都要留下"
  );
});

// 作品数显示在卡片底部一行里，长数字会把这行挤满，所以上万要收成万位。
test("作品数按量级格式化，数不出来时返回空串", () => {
  assert.strictEqual(core.formatItemCount(0), "0 张");
  assert.strictEqual(core.formatItemCount(342), "342 张");
  assert.strictEqual(core.formatItemCount(9999), "9999 张");
  assert.strictEqual(core.formatItemCount(12000), "1.2 万张");
  // 尚未查询 / 查询失败 —— 调用方据此整块省略，不能显示成 "0 张"
  assert.strictEqual(core.formatItemCount(null), "");
  assert.strictEqual(core.formatItemCount(undefined), "");
  assert.strictEqual(core.formatItemCount(-1), "");
});

// ---- 更新水位线 ----
//
// Danbooru 的 /posts.json 永远返回"最近 N 条"，不区分新旧。
// 不拿 lastSeenPostId 过滤的话，首次检查会把该画师最近 24 张全部报成新收录 ——
// 实测每张卡的角标都是 24，收件箱一次涌进 144 条。

const POSTS = [
  { id: "danbooru:300", externalId: "300", platform: "danbooru", indexedAt: "2026-07-28" },
  { id: "danbooru:200", externalId: "200", platform: "danbooru", indexedAt: "2026-07-20" },
  { id: "danbooru:100", externalId: "100", platform: "danbooru", indexedAt: "2026-07-01" }
];

test("首次检查只建立基线，一条都不报成新收录", () => {
  const marked = core.applyUpdateBaseline(POSTS, "");
  assert.strictEqual(marked.filter((entry) => !entry.seen).length, 0,
    "没有水位线时全部视为已知，否则用户第一次点检查就被灌满收件箱");
  // 但水位线必须记下来，否则下次仍然分不清新旧
  assert.strictEqual(core.highestPostId(POSTS, ""), 300);
});

test("有水位线后，只有 id 更大的才算新收录", () => {
  const marked = core.applyUpdateBaseline(POSTS, "200");
  const fresh = marked.filter((entry) => !entry.seen).map((entry) => entry.externalId);
  assert.deepStrictEqual(fresh, ["300"], "等于水位线的那条不算新");
});

test("没有更新时水位线保持不变，不会倒退", () => {
  assert.strictEqual(core.highestPostId([], "250"), 250);
  // 返回的都比水位线旧时也不能倒退
  assert.strictEqual(core.highestPostId(POSTS, "500"), 500);
});

// 再次检查时，已存条目的已读状态由用户说了算，水位线不得改写它 ——
// 两个方向都不能错：读过的不能变回未读，没读的也不能被悄悄标成已读。
test("再次检查不会篡改已有条目的已读状态", () => {
  const merged = core.mergeUpdates([], core.applyUpdateBaseline(POSTS, "100"));
  const afterRead = merged.map((entry) => entry.externalId === "300" ? { ...entry, seen: true } : entry);

  const remerged = core.mergeUpdates(afterRead, core.applyUpdateBaseline(POSTS, "300"));
  const state = Object.fromEntries(remerged.map((entry) => [entry.externalId, entry.seen]));
  assert.strictEqual(state["300"], true, "读过的不能变回未读");
  assert.strictEqual(state["200"], false, "用户没读过的不能因为水位线上移就被当成已读");
});

test("保存抽屉草稿会合入检查期间写入的运行态", () => {
  const draft = core.createProfile({
    id: "artist-runtime", folderId: "folder-runtime", displayName: "草稿名称",
    aliases: ["draft-alias"],
    identities: [{ id: "danbooru-runtime", platform: "danbooru", externalId: "1", canonicalName: "artist", lastSeenPostId: "100" }],
    updates: [{ id: "danbooru:100", externalId: "100", seen: false }],
    ignoredSuggestions: ["alias:old"]
  });
  const stored = core.createProfile({
    ...draft,
    displayName: "旧名称",
    aliases: ["stored-alias"],
    identities: [{ id: "danbooru-runtime", platform: "danbooru", externalId: "1", canonicalName: "artist", lastCheckedAt: 123, lastSeenPostId: "200" }],
    updates: [{ id: "danbooru:200", externalId: "200", seen: true, savedToEagle: true }],
    ignoredSuggestions: ["avatar:cover"]
  });
  const merged = core.mergeProfileRuntime(draft, stored);
  assert.strictEqual(merged.displayName, "草稿名称", "表单文字仍由草稿拥有");
  assert.deepStrictEqual(merged.aliases, ["draft-alias"], "未保存的别名不被后台快照覆盖");
  assert.strictEqual(merged.identities[0].lastSeenPostId, "200", "检查水位线不能被旧草稿倒退");
  assert.strictEqual(merged.identities[0].lastCheckedAt, 123);
  assert.deepStrictEqual(merged.updates.map((entry) => entry.id), ["danbooru:200"], "收件箱以最新持久态为准");
  assert.deepStrictEqual(merged.ignoredSuggestions, ["alias:old", "avatar:cover"], "忽略建议必须合并而不是覆盖");
});

test("改绑到新的外部身份时不继承旧水位线", () => {
  const draft = core.createProfile({
    id: "artist-rebind", folderId: "folder-rebind", displayName: "改绑",
    identities: [{ id: "shared-id", platform: "danbooru", externalId: "2", lastSeenPostId: "" }]
  });
  const stored = core.createProfile({
    ...draft,
    identities: [{ id: "shared-id", platform: "danbooru", externalId: "1", lastSeenPostId: "999", lastCheckedAt: 123 }]
  });
  const merged = core.mergeProfileRuntime(draft, stored);
  assert.strictEqual(merged.identities[0].lastSeenPostId, "", "旧身份的游标不能污染新绑定");
});

console.log("core tests passed");
