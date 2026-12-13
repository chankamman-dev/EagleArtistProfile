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

  // ---- 假插画：由 dev-server 的 /art/ 路由生成，走真实 HTTP ----
  function artFor(name, dark) {
    return `${location.origin}/art/${encodeURIComponent(name)}.svg${dark ? "?dark=1" : ""}`;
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
      description: artist.id === "f-take"
        ? "https://x.com/takegarou\nhttps://www.pixiv.net/users/1234"
        : "",
      children: [],
      open: async () => console.log("[dev-eagle] folder.open", artist.name),
      save: async () => {}
    })),
    open: async () => {}, save: async () => {}
  }];

  if (new URLSearchParams(location.search).get("demo") === "1") {
    folderTree[0].children.push({ id:"f-extra", name:"画集 · 草图", description:"https://twitter.com/Wadarco", children:[] });
  }
  const flatFolders = [folderTree[0], ...folderTree[0].children];

  function itemsFor(folderId, limit) {
    const artist = ARTISTS.find((entry) => entry.id === folderId);
    if (!artist) return [];
    const total = Math.min(artist.count, limit || artist.count);
    const items = [];
    for (let index = 0; index < total; index += 1) {
      items.push({
        id: `dev-${folderId}-${index}`,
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
  let devMaximized = false;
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
      setAlwaysOnTop: async () => {},
      isMaximized: async () => devMaximized,
      maximize: async () => { devMaximized = true; },
      unmaximize: async () => { devMaximized = false; },
      minimize: async () => console.log("[dev-eagle] minimize")
    },
    shell: { openExternal: async (url) => console.log("[dev-eagle] openExternal", url) },
    notification: { show: async (options) => console.log("[dev-eagle] notification", options) },
    app: { theme: Promise.resolve(new URLSearchParams(location.search).get("theme") === "light" ? "LIGHT" : "DARK"), show: async () => {} },
    onPluginCreate: (fn) => { showHandlers.create.push(fn); },
    onPluginShow: (fn) => { showHandlers.show.push(fn); },
    onLibraryChanged: (fn) => { showHandlers.library.push(fn); },
    onPluginBeforeExit: () => {},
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
      previewUrl: artFor(`post${id}`, false), imageUrl: artFor(`post${id}`, true),
      indexedAt: new Date(now - id % 5 * DAY).toISOString(),
      characterTags: ["naruto_maki_(naruto05)", "okabe_rintarou"],
      workTags: ["girls_band_cry", "steins;gate"],
      sourceUrl: `https://x.com/artist/status/${id}`,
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
    // 开发页必须覆盖真实收件箱的密度：多个创作者、每组数十张，
    // 否则“单组 3 张”的样例会掩盖布局撑列、展开溢出等问题。
    const makeUpdates = (firstId, total, unreadCount) => Array.from(
      { length: total }, (_, index) => update(firstId - index, index >= unreadCount)
    );
    rows.find((row) => row.folder === "f-danlan").updates = makeUpdates(11902371, 31, 7);
    rows.find((row) => row.folder === "f-si").updates = makeUpdates(11805211, 25, 4);
    rows.find((row) => row.folder === "f-morii").updates = makeUpdates(11726848, 24, 3);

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
  // 仅在开发预览显式开启。用真实队列和本地 SVG 演练失败、重试与切换画质。
  if (params.get("demo") === "1") {
    const api = window.ArtistLibraryConnectors;
    api.publicAvatar = async source => artFor(source.profileUrl.split("/").pop(), false);
    api.fetchArtistPosts = async (_, { limit, beforeId }) => {
      const available = (Number(beforeId) || 8800041) - 8800001;
      return Array.from({ length: Math.min(limit, available) }, (_, index) => {
        const id = 8800000 + available - index;
        const url = location.origin + "/art/" + id + ".svg";
        return { id, file_url:url, preview_file_url:url, large_file_url:url,
          image_width:1200, image_height:900, file_size:id % 23 * 125000 + 130000,
          file_ext:"jpg", score:id % 249, rating:"g", tag_string_artist:"studio_demo",
          tag_string_general:"abstract shapes" };
      });
    };
    api.fetchArtistCommentary = async () => ({ originalTitle:"本地预览作品" });
    const failed = new Set();
    window.eagle.item.addFromURL = async url => {
      await new Promise(resolve => setTimeout(resolve, 650));
      if (url.includes("8800039") && !failed.has(url)) {
        failed.add(url);
        throw new Error("模拟超时：可重试此任务");
      }
    };
    document.getElementById("harvestQuery").value = "studio_demo";
  }
  const key = window.ArtistProfileStore.FALLBACK_KEY;
  if (params.get("reset") === "1" || !window.localStorage.getItem(key)) seedProfiles();

  // index.html 的脚本都加载完后，plugin.js 会注册 onPluginCreate。
  // DOMContentLoaded 时统一触发，模拟 Eagle 的启动时序。
  document.addEventListener("DOMContentLoaded", () => {
    for (const fn of showHandlers.create) fn();
  });
})();
