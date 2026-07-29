// 假 eagle API + 种子数据。只由 dev-server.js 注入到 /dev.html，
// 真实插件（index.html）永远不加载这个文件。
//
// 覆盖 plugin.js 实际用到的全部 eagle.* 调用面（见 HANDOFF）。
// 数据刻意造了几类边界：无来源画师、0 张作品、三个以上来源、
// 深色插画（测文字保护）、久未检查（测 stale 提示）、未读更新（测徽章）。
(function initDevEagle() {
  "use strict";

  const LIBRARY = { name: "开发样例库", path: "G:/dev-sample.library", modificationTime: Date.now() };
  const DAY = 24 * 60 * 60 * 1000;

  // ---- 假插画：SVG 渐变 data URI，色相由名字决定，离线可用 ----
  function hueOf(text) {
    let hash = 0;
    for (const ch of text) hash = (hash * 31 + ch.codePointAt(0)) % 360;
    return hash;
  }

  function artFor(name, dark) {
    const h = hueOf(name);
    const l1 = dark ? 16 : 62;
    const l2 = dark ? 8 : 38;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">`
      + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`
      + `<stop offset="0" stop-color="hsl(${h},62%,${l1}%)"/>`
      + `<stop offset="1" stop-color="hsl(${(h + 70) % 360},55%,${l2}%)"/></linearGradient></defs>`
      + `<rect width="640" height="400" fill="url(#g)"/>`
      + `<circle cx="470" cy="150" r="120" fill="hsl(${(h + 150) % 360},70%,${dark ? 26 : 78}%)" opacity=".55"/>`
      + `<text x="24" y="376" font-size="28" fill="rgba(255,255,255,.35)" font-family="sans-serif">${name}</text>`
      + `</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  // ---- 画师文件夹与素材 ----
  const ARTISTS = [
    { id: "f-wada", name: "wada_arco", count: 658, dark: false },
    { id: "f-danlan", name: "淡蓝蓝子", count: 157, dark: false },
    { id: "f-take", name: "竹", count: 184, dark: false },
    { id: "f-toi8", name: "toi8", count: 0, dark: false },
    { id: "f-modare", name: "モ誰", count: 624, dark: false },
    { id: "f-pako", name: "pako", count: 539, dark: false },
    { id: "f-si", name: "si_(wooupp)", count: 73, dark: true },
    { id: "f-morii", name: "森井しづき", count: 93, dark: false }
  ];

  const folderTree = [{
    id: "f-root", name: "画师", description: "", children: ARTISTS.map((artist) => ({
      id: artist.id,
      name: artist.name,
      description: "",
      children: [],
      open: async () => console.log("[dev-eagle] folder.open", artist.name),
      save: async () => {}
    })),
    open: async () => {}, save: async () => {}
  }];

  const flatFolders = [folderTree[0], ...folderTree[0].children];

  function itemsFor(folderId, limit) {
    const artist = ARTISTS.find((entry) => entry.id === folderId);
    if (!artist) return [];
    const total = Math.min(artist.count, limit || artist.count);
    const items = [];
    for (let index = 0; index < total; index += 1) {
      items.push({
        // 沿用 Grabber 命名，判重逻辑在 dev 里也走真实路径
        name: `${10000000 + index * 37},${artist.name},original,unknown`,
        url: "",
        tags: [],
        annotation: "1girl, solo",
        thumbnailURL: artFor(artist.name, artist.dark),
        fileURL: artFor(artist.name, artist.dark)
      });
    }
    return items;
  }

  // ---- eagle 桩 ----
  const showHandlers = { create: [], show: [], library: [], theme: [] };
  window.eagle = {
    library: { info: async () => ({ ...LIBRARY }) },
    folder: {
      getAll: async () => folderTree,
      getById: async (id) => flatFolders.find((folder) => folder.id === id) || null,
      getSelected: async () => [folderTree[0].children[0]]
    },
    item: {
      get: async (query) => itemsFor((query.folders || [])[0], query.limit),
      count: async (query) => {
        const artist = ARTISTS.find((entry) => (query.folders || []).includes(entry.id));
        return artist ? artist.count : 0;
      },
      getSelected: async () => [],
      addFromURL: async (url, payload) => {
        await new Promise((resolve) => setTimeout(resolve, 250));
        console.log("[dev-eagle] addFromURL", payload && payload.name);
      }
    },
    window: {
      isAlwaysOnTop: async () => false,
      setAlwaysOnTop: async () => {}
    },
    shell: { openExternal: async (url) => console.log("[dev-eagle] openExternal", url) },
    app: { theme: Promise.resolve("DARK"), show: async () => {} },
    onPluginCreate: (fn) => { showHandlers.create.push(fn); },
    onPluginShow: (fn) => { showHandlers.show.push(fn); },
    onLibraryChanged: (fn) => { showHandlers.library.push(fn); },
    onThemeChanged: (fn) => { showHandlers.theme.push(fn); }
  };

  // ---- 种子档案：写进 localStorage 兜底存储（浏览器里没有 fs） ----
  function seedProfiles() {
    const core = window.ArtistProfileCore;
    const storeApi = window.ArtistProfileStore;
    let store = storeApi.emptyStore();
    const now = Date.now();

    const danbooru = (name, id, checkedAgoDays, seen) => core.normalizeIdentity({
      platform: "danbooru", canonicalName: name, externalId: String(id),
      profileUrl: `https://danbooru.donmai.us/artists/${id}`, status: "confirmed",
      lastCheckedAt: checkedAgoDays == null ? 0 : now - checkedAgoDays * DAY,
      lastSeenPostId: seen || ""
    });
    const x = (handle) => core.normalizeIdentity({
      platform: "x", profileUrl: `https://x.com/${handle}`, status: "confirmed"
    });
    const site = (label, url) => core.normalizeIdentity({ platform: "website", label, profileUrl: url });
    const update = (id, seen) => ({
      id: `danbooru:${id}`, externalId: String(id), platform: "danbooru",
      title: `新收录 #${id}`, pageUrl: `https://danbooru.donmai.us/posts/${id}`,
      previewUrl: artFor(`post${id}`, false), indexedAt: new Date(now - id % 5 * DAY).toISOString(),
      seen
    });

    const rows = [
      { folder: "f-wada", name: "wada_arco", aliases: ["ワダアルコ"], identities: [x("wadarco"), danbooru("wada_arco", 1, 45, "11000000")] },
      { folder: "f-danlan", name: "淡蓝蓝子", identities: [danbooru("danlan", 2, 2, "11500000"), site("微博", "https://weibo.com/u/1")], updates: [update(11500011, false), update(11500007, false), update(11400001, true)] },
      { folder: "f-take", name: "竹", identities: [] },
      { folder: "f-toi8", name: "toi8", identities: [danbooru("toi8", 4, 3, "9000000")] },
      { folder: "f-modare", name: "モ誰", aliases: ["modare"], identities: [x("modare"), danbooru("modare", 5, 5, "10000000"), site("Pixiv", "https://www.pixiv.net/users/5")] },
      { folder: "f-pako", name: "pako", aliases: ["pako_(pakosun)", "ぱこ"], identities: [x("pako"), danbooru("pako", 6, 8, "10500000"), site("个人站", "https://pako.example"), site("作品集", "https://folio.example")] },
      { folder: "f-si", name: "si", aliases: ["si_(wooupp)"], identities: [x("wooupp")] },
      { folder: "f-morii", name: "森井しづき", identities: [danbooru("morii_shizuki", 8, 12, "10800000")] }
    ];
    for (const row of rows) {
      storeApi.setProfile(store, LIBRARY, core.createProfile({
        libraryPath: LIBRARY.path,
        displayName: row.name,
        aliases: row.aliases || [],
        folderIds: [row.folder],
        primaryFolderId: row.folder,
        identities: row.identities,
        updates: row.updates || [],
        syncDescription: false
      }));
    }
    storeApi.saveWithStatus(window.eagle, window.localStorage, store, LIBRARY);
    console.log("[dev-eagle] 已写入种子档案", rows.length);
  }

  const params = new URLSearchParams(location.search);
  const key = window.ArtistProfileStore.FALLBACK_KEY;
  if (params.get("reset") === "1" || !window.localStorage.getItem(key)) seedProfiles();

  // index.html 的脚本都加载完后，plugin.js 会注册 onPluginCreate。
  // DOMContentLoaded 时统一触发，模拟 Eagle 的启动时序。
  document.addEventListener("DOMContentLoaded", () => {
    for (const fn of showHandlers.create) fn();
  });
})();
