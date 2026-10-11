(function initArtistLibraryCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistProfileCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createArtistLibraryCore() {
  "use strict";

  const PROFILE_VERSION = 2;
  const DESCRIPTION_HEADER = "【画师档案】";
  const PLATFORM_LABELS = {
    x: "X",
    danbooru: "Danbooru",
    pixiv: "Pixiv",
    weibo: "微博",
    artstation: "ArtStation",
    bilibili: "Bilibili",
    website: "主页"
  };

  function cleanText(value) {
    return String(value == null ? "" : value).replace(/\r\n/g, "\n").trim();
  }

  function createId(prefix) {
    return `${prefix || "id"}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function unique(values) {
    const result = [];
    const seen = new Set();
    for (const value of values || []) {
      const text = cleanText(value);
      const key = text.toLocaleLowerCase();
      if (!text || seen.has(key)) continue;
      seen.add(key);
      result.push(text);
    }
    return result;
  }

  function normalizeAliases(value) {
    const list = Array.isArray(value)
      ? value
      : cleanText(value).split(/[\n,，;；]+/g);
    return unique(list);
  }

  const NAMED_ENTITIES = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " "
  };

  function fromCodePoint(code, fallback) {
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff
      ? String.fromCodePoint(code)
      : fallback;
  }

  // Eagle 的文件夹描述是富文本，取出来的字符串里会有 &amp; 之类的实体。
  // 命名实体放在最后解码，避免 &amp;lt; 被二次解码成 <。
  function decodeHtmlEntities(value) {
    return String(value == null ? "" : value)
      .replace(/&#x([0-9a-f]+);/gi, (match, hex) => fromCodePoint(parseInt(hex, 16), match))
      .replace(/&#(\d+);/g, (match, dec) => fromCodePoint(Number(dec), match))
      .replace(/&(amp|lt|gt|quot|apos|nbsp);/gi, (match, name) =>
        NAMED_ENTITIES[name.toLocaleLowerCase()] || match);
  }

  function stripHtmlToText(value) {
    return String(value == null ? "" : value)
      .replace(/<\s*br\s*\/?\s*>/gi, "\n")
      .replace(/<\s*\/?\s*(?:p|div|li|tr|h[1-6])\b[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, "");
  }

  function looksLikeHtml(value) {
    return /<[a-z!/][^>]*>/i.test(String(value == null ? "" : value));
  }

  // 裸链接结尾常粘着标点或 HTML 残渣。右括号要特殊对待：
  // Danbooru 画师标签形如 name_(suffix)，无脑剥掉会切坏地址。
  function trimUrlTail(value) {
    let text = String(value == null ? "" : value);
    let previous;
    do {
      previous = text;
      text = text
        .replace(/&(?:quot|gt|lt|amp|apos|nbsp);$/i, "")
        .replace(/[。，、；;：!！?？"'<>【】\]]+$/g, "");
    } while (text !== previous);
    while (/[)）]$/.test(text)) {
      const opened = (text.match(/[(（]/g) || []).length;
      const closed = (text.match(/[)）]/g) || []).length;
      if (opened >= closed) break;
      text = text.slice(0, -1);
    }
    return text;
  }

  function normalizeUrl(value) {
    let text = cleanText(value).replace(/\\\//g, "/");
    if (!text) return "";
    if (/^[\w.-]+\.[a-z]{2,}(?:[/:?#]|$)/i.test(text)) text = `https://${text}`;
    try {
      const parsed = new URL(text);
      if (!["http:", "https:"].includes(parsed.protocol)) return "";
      return parsed.href;
    } catch (_) {
      return "";
    }
  }

  function platformForUrl(value) {
    try {
      const host = new URL(normalizeUrl(value)).hostname.replace(/^www\./, "").toLocaleLowerCase();
      if (host === "x.com" || host.endsWith(".x.com") || host.includes("twitter.com")) return "x";
      if (host.includes("danbooru.donmai.us")) return "danbooru";
      if (host.includes("pixiv.net") || host.endsWith("fanbox.cc")) return "pixiv";
      if (host.includes("weibo.com")) return "weibo";
      if (host.includes("artstation.com")) return "artstation";
      if (host.includes("bilibili.com")) return "bilibili";
      return "website";
    } catch (_) {
      return "website";
    }
  }

  function labelForPlatform(platform, customLabel) {
    return cleanText(customLabel) || PLATFORM_LABELS[platform] || "主页";
  }

  function labelForUrl(url) {
    return labelForPlatform(platformForUrl(url));
  }

  function normalizeAvatar(value) {
    const source = value && typeof value === "object" ? value : {};
    const type = ["data", "eagle-item", "remote"].includes(source.type) ? source.type : "";
    const dataUrl = cleanText(source.dataUrl);
    const url = cleanText(source.url);
    if (!type || (!dataUrl && !url)) return null;
    return {
      type,
      dataUrl: dataUrl.startsWith("data:image/") ? dataUrl : "",
      url: url && (normalizeUrl(url) || url.startsWith("blob:")) ? url : "",
      itemId: cleanText(source.itemId),
      updatedAt: Number(source.updatedAt) || Date.now()
    };
  }

  function clampNumber(value, minimum, maximum, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(maximum, Math.max(minimum, number));
  }

  function normalizeHexColor(value, fallback) {
    const color = cleanText(value);
    return /^#[0-9a-f]{6}$/i.test(color) ? color.toLocaleLowerCase() : fallback;
  }

  // 单张画师卡只保存与这张图片本身有关的构图参数。
  // 渐变、整体透明度等 Library 视觉规则由 normalizeCardTheme 统一管理。
  function normalizeCardAppearance(value) {
    const source = value && typeof value === "object" ? value : {};
    const legacyOffsetX = Number.isFinite(Number(source.positionX))
      ? (50 - Number(source.positionX)) * 0.4
      : 0;
    const legacyOffsetY = Number.isFinite(Number(source.positionY))
      ? (50 - Number(source.positionY)) * 0.4
      : 0;
    return {
      image: normalizeAvatar(source.image),
      fitMode: ["contain", "cover", "free"].includes(source.fitMode) ? source.fitMode : "cover",
      zoom: clampNumber(source.zoom, 0.5, 3, 1),
      offsetX: clampNumber(source.offsetX, -100, 100, legacyOffsetX),
      offsetY: clampNumber(source.offsetY, -100, 100, legacyOffsetY)
    };
  }

  function normalizeGradientStop(value, fallback) {
    const source = value && typeof value === "object" ? value : {};
    return {
      position: clampNumber(source.position, 0, 100, fallback.position),
      color: normalizeHexColor(source.color, fallback.color),
      opacity: clampNumber(source.opacity, 0, 100, fallback.opacity)
    };
  }

  // Library 主题会被所有画师卡共用。三个色标足以做出可控的文字遮罩，
  // 同时不会把高频设置膨胀成一套完整图形软件。
  // 卡片遮罩应与卡片表面同源。这两个旧值是历史上的面板色，
  // 批次 A 把表面换成中性灰之后，存量数据里的遮罩就偏蓝绿了。
  const SCRIM_COLOR = "#141418";
  const LEGACY_SCRIM_COLORS = ["#11171b", "#151b1f"];

  function migrateScrimColor(color) {
    return LEGACY_SCRIM_COLORS.includes(String(color).toLowerCase()) ? SCRIM_COLOR : color;
  }

  function normalizeCardTheme(value) {
    const source = value && typeof value === "object" ? value : {};
    const defaults = [
      { position: 0, color: SCRIM_COLOR, opacity: 88 },
      { position: 34, color: SCRIM_COLOR, opacity: 46 },
      { position: 68, color: SCRIM_COLOR, opacity: 0 }
    ];
    const supplied = Array.isArray(source.gradientStops) ? source.gradientStops.slice(0, 3) : [];
    const stops = defaults.map((fallback, index) => {
      const stop = normalizeGradientStop(supplied[index], fallback);
      return { ...stop, color: migrateScrimColor(stop.color) };
    }).sort((a, b) => a.position - b.position);
    return {
      imageOpacity: clampNumber(source.imageOpacity, 15, 100, 92),
      gradientAngle: clampNumber(source.gradientAngle, 0, 359, 90),
      gradientStops: stops
    };
  }

  function normalizeIdentity(value) {
    const source = value && typeof value === "object" ? value : {};
    const profileUrl = normalizeUrl(source.profileUrl || source.url);
    const platform = cleanText(source.platform) || platformForUrl(profileUrl);
    const status = ["candidate", "confirmed"].includes(source.status) ? source.status : "confirmed";
    return {
      id: cleanText(source.id) || createId("identity"),
      platform,
      label: labelForPlatform(platform, source.label),
      profileUrl,
      handle: cleanText(source.handle),
      externalId: cleanText(source.externalId),
      canonicalName: cleanText(source.canonicalName),
      aliases: normalizeAliases(source.aliases || source.otherNames),
      associatedUrls: unique((source.associatedUrls || []).map(normalizeUrl).filter(Boolean)),
      status,
      provenance: cleanText(source.provenance) || "user",
      lastCheckedAt: Number(source.lastCheckedAt) || 0,
      lastSeenPostId: cleanText(source.lastSeenPostId),
      lastError: cleanText(source.lastError)
    };
  }

  function normalizeIdentities(value, legacyLinks) {
    const source = Array.isArray(value) ? value : [];
    const migrated = source.length
      ? source
      : (Array.isArray(legacyLinks) ? legacyLinks : []).map((link) => {
        const detected = platformForUrl(link && link.url);
        return {
          // A legacy Danbooru URL is only a homepage link. It is not a
          // verified binding until Artist ID and canonical tag are confirmed.
          platform: detected === "danbooru" ? "website" : detected,
          label: link && link.label,
          profileUrl: link && link.url,
          provenance: "legacy-link",
          status: "confirmed"
        };
      });
    const result = [];
    const seen = new Set();
    for (const entry of migrated) {
      const identity = normalizeIdentity(entry);
      const key = identity.externalId
        ? `${identity.platform}:${identity.externalId}`.toLocaleLowerCase()
        : `${identity.platform}:${identity.profileUrl || identity.handle || identity.canonicalName}`.toLocaleLowerCase();
      if ((!identity.profileUrl && !identity.handle && !identity.externalId && !identity.canonicalName) || seen.has(key)) continue;
      seen.add(key);
      result.push(identity);
    }
    return result;
  }

  function normalizeArtistCommentary(value) {
    const source = value && typeof value === "object" ? value : {};
    return {
      originalTitle: cleanText(source.originalTitle || source.original_title),
      originalDescription: cleanText(source.originalDescription || source.original_description),
      translatedTitle: cleanText(source.translatedTitle || source.translated_title),
      translatedDescription: cleanText(source.translatedDescription || source.translated_description)
    };
  }

  function normalizeUpdate(value) {
    const source = value && typeof value === "object" ? value : {};
    const platform = cleanText(source.platform) || "danbooru";
    const externalId = cleanText(source.externalId || source.id);
    return {
      id: cleanText(source.id) || `${platform}:${externalId || createId("update")}`,
      platform,
      externalId,
      title: cleanText(source.title),
      pageUrl: normalizeUrl(source.pageUrl),
      sourceUrl: normalizeUrl(source.sourceUrl),
      previewUrl: normalizeUrl(source.previewUrl),
      largeImageUrl: normalizeUrl(source.largeImageUrl),
      imageUrl: normalizeUrl(source.imageUrl),
      width: Math.max(0, Math.round(Number(source.width) || 0)),
      height: Math.max(0, Math.round(Number(source.height) || 0)),
      indexedAt: cleanText(source.indexedAt),
      publishedAt: cleanText(source.publishedAt),
      artistTags: normalizeAliases(source.artistTags),
      generalTags: normalizeAliases(source.generalTags),
      characterTags: normalizeAliases(source.characterTags),
      workTags: normalizeAliases(source.workTags),
      metaTags: normalizeAliases(source.metaTags),
      score: Number(source.score) || 0,
      rating: cleanText(source.rating),
      fileExt: cleanText(source.fileExt),
      fileSize: Math.max(0, Math.round(Number(source.fileSize) || 0)),
      commentary: normalizeArtistCommentary(source.commentary),
      detailsLoaded: Boolean(source.detailsLoaded),
      seen: Boolean(source.seen),
      savedToEagle: Boolean(source.savedToEagle),
      discoveredAt: Number(source.discoveredAt) || Date.now()
    };
  }

  function normalizeUpdates(value) {
    const result = [];
    const seen = new Set();
    for (const entry of Array.isArray(value) ? value : []) {
      const update = normalizeUpdate(entry);
      if (!update.externalId || seen.has(update.id)) continue;
      seen.add(update.id);
      result.push(update);
    }
    return result.sort((a, b) => String(b.indexedAt).localeCompare(String(a.indexedAt)));
  }

  function normalizeSuggestionKeys(value) {
    return unique((Array.isArray(value) ? value : [])
      .map((entry) => cleanText(entry))
      .filter(Boolean))
      .slice(0, 240);
  }

  function suggestionKey(suggestion) {
    const source = suggestion && typeof suggestion === "object" ? suggestion : {};
    return cleanText(source.id) || `${cleanText(source.kind)}:${cleanText(source.value)}`;
  }

  function createProfile(input) {
    const value = input || {};
    const legacyFolderId = cleanText(value.folderId);
    const folderIds = unique([
      ...(Array.isArray(value.folderIds) ? value.folderIds : []),
      legacyFolderId
    ]);
    return {
      version: PROFILE_VERSION,
      id: cleanText(value.id) || (legacyFolderId ? `artist_${legacyFolderId}` : createId("artist")),
      libraryPath: cleanText(value.libraryPath),
      displayName: cleanText(value.displayName),
      aliases: normalizeAliases(value.aliases),
      avatar: normalizeAvatar(value.avatar),
      cardAppearance: normalizeCardAppearance(value.cardAppearance),
      identities: normalizeIdentities(value.identities, value.links),
      folderIds,
      primaryFolderId: cleanText(value.primaryFolderId) || folderIds[0] || "",
      note: cleanText(value.note),
      syncDescription: value.syncDescription !== false,
      updates: normalizeUpdates(value.updates),
      ignoredSuggestions: normalizeSuggestionKeys(value.ignoredSuggestions),
      createdAt: Number(value.createdAt) || Date.now(),
      updatedAt: Number(value.updatedAt) || Date.now()
    };
  }

  function profileLinks(profileInput) {
    const profile = createProfile(profileInput);
    return profile.identities
      .filter((identity) => identity.profileUrl)
      .map((identity) => ({
        id: identity.id,
        label: identity.label,
        url: identity.profileUrl,
        platform: identity.platform
      }));
  }

  function hrefsFromHtml(value) {
    const found = [];
    const pattern = /<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
    let match = pattern.exec(String(value == null ? "" : value));
    while (match) {
      const url = normalizeUrl(trimUrlTail(decodeHtmlEntities(match[1] || match[2] || match[3] || "")));
      if (url) found.push(url);
      match = pattern.exec(String(value == null ? "" : value));
    }
    return found;
  }

  // Eagle 把文件夹描述存成富文本。<a href="URL" target="_blank">URL</a> 这种结构
  // 若直接用 /https?:\/\/[^\s]+/ 去扫，会把结尾的引号和 </a> 一起吃进地址里，
  // 得到 ...%22 和 ...%3C/a%3E 两条坏链接。所以先取 href、再剥标签，最后才扫裸链接。
  function extractLinksFromText(value) {
    const raw = String(value == null ? "" : value);
    const hrefLinks = looksLikeHtml(raw) ? hrefsFromHtml(raw) : [];
    const plain = cleanText(decodeHtmlEntities(stripHtmlToText(raw)));
    const keptLines = [];
    const textLinks = [];

    for (const line of plain.split("\n")) {
      const matches = line.match(/https?:\/\/[^\s]+/gi) || [];
      if (!matches.length) {
        keptLines.push(line);
        continue;
      }
      for (const candidate of matches) {
        const url = normalizeUrl(trimUrlTail(candidate));
        if (url) textLinks.push(url);
      }
      const remaining = line
        .replace(/https?:\/\/[^\s]+/gi, "")
        .replace(/^[\s:：\-–—]+|[\s:：\-–—]+$/g, "");
      if (remaining && remaining !== DESCRIPTION_HEADER && !/^(名称|别名|链接|备注)[:：]?$/.test(remaining)) {
        keptLines.push(remaining);
      }
    }

    // 锚点的 href 与其可见文本通常是同一个地址，去重后只留一条。
    const links = unique([...hrefLinks, ...textLinks]).map((url) => ({ label: labelForUrl(url), url }));
    return {
      identities: normalizeIdentities([], links),
      links,
      note: cleanText(keptLines.join("\n"))
    };
  }

  function buildDescription(profileInput) {
    const profile = createProfile(profileInput);
    const lines = [DESCRIPTION_HEADER];
    if (profile.displayName) lines.push(`名称：${profile.displayName}`);
    if (profile.aliases.length) lines.push(`别名：${profile.aliases.join(" / ")}`);
    const links = profileLinks(profile);
    if (links.length) {
      lines.push("链接：");
      for (const link of links) lines.push(`${link.label}：${link.url}`);
    }
    if (profile.note) lines.push("", "备注：", profile.note);
    return lines.join("\n");
  }

  function searchText(profileInput) {
    const profile = createProfile(profileInput);
    return [
      profile.displayName,
      ...profile.aliases,
      ...profile.identities.flatMap((identity) => [
        identity.label,
        identity.profileUrl,
        identity.handle,
        identity.externalId,
        identity.canonicalName,
        ...identity.aliases,
        ...identity.associatedUrls
      ]),
      profile.note
    ].join("\n").toLocaleLowerCase();
  }

  function matchProfile(profile, query) {
    const text = cleanText(query).toLocaleLowerCase();
    return !text || searchText(profile).includes(text);
  }

  function profileHasPlatform(profileInput, platform) {
    const profile = createProfile(profileInput);
    return profile.identities.some((identity) => identity.platform === platform && identity.status === "confirmed");
  }

  function identityForPlatform(profileInput, platform) {
    const profile = createProfile(profileInput);
    return profile.identities.find((identity) => identity.platform === platform) || null;
  }

  // eagle.folder.getAll() 返回的是**树**，每个节点带 children。
  // 直接当扁平数组用会只看到顶层文件夹，画师文件夹几乎都是子节点，
  // 于是 folderById 永远落空、卡片显示"文件夹不可用"、父级回溯也失效。
  // 返回的是 Eagle 原始 folder 对象本身（不克隆），
  // 因为调用方依赖它们的 open() / save() 等原型方法。
  function flattenFolders(folders) {
    const result = [];
    const walk = (list) => {
      for (const folder of Array.isArray(list) ? list : []) {
        if (!folder || !folder.id) continue;
        result.push(folder);
        if (Array.isArray(folder.children) && folder.children.length) walk(folder.children);
      }
    };
    walk(folders);
    return result;
  }

  // 层级深度单独算，不写回 folder 对象，避免污染 Eagle 的原生实例。
  function folderDepths(folders) {
    const flat = flattenFolders(folders);
    const byId = new Map(flat.map((folder) => [folder.id, folder]));
    const depths = new Map();
    for (const folder of flat) {
      let depth = 0;
      let cursor = cleanText(folder.parent);
      const visited = new Set();
      while (cursor && byId.has(cursor) && !visited.has(cursor)) {
        visited.add(cursor);
        depth += 1;
        cursor = cleanText(byId.get(cursor).parent);
      }
      depths.set(folder.id, depth);
    }
    return depths;
  }

  // 用户的画师文件夹里普遍存着 danbooru.donmai.us/posts?tags=xxx 这类链接。
  // 从中取出画师标签，可以直接拿来预填搜索框 —— 省去手动猜罗马字标签。
  function danbooruTagFromUrl(value) {
    const url = normalizeUrl(value);
    if (!url || !/danbooru\.donmai\.us/i.test(url)) return "";
    try {
      const parsed = new URL(url);
      const tags = parsed.searchParams.get("tags") || "";
      // 检索式里可能带 order:/z= 等附加项，只取第一个非 metatag 的词
      const first = tags.split(/[+\s]+/).map((tag) => cleanText(tag))
        .find((tag) => tag && !tag.includes(":"));
      if (first) return first;
      const byPath = /\/artists\/(\d+)/.exec(parsed.pathname);
      return byPath ? "" : "";
    } catch (_) {
      return "";
    }
  }

  // 首字占位色按名字取色相。原先全部用同一个 accent 青，
  // 卡片色块完全一致，本该提供辨识度的元素反而成了重复噪音，
  // 而且冷色块压在暖色插画上很扎眼。
  function avatarHue(name) {
    const text = String(name == null ? "" : name);
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) {
      hash = (hash * 31 + text.charCodeAt(index)) % 360;
    }
    return hash;
  }

  const STALE_CHECK_MS = 30 * 24 * 60 * 60 * 1000;

  // 卡片状态按**异常**显示，不按字段显示。
  // 原先无条件输出「检查于… / 尚未检查来源」，绝大多数卡片是同一句，
  // 占满底部整行却不传递信息，还压在插画上难以辨认。
  // 返回 "" 表示这张卡不必出声。
  function cardStatusLevel(profile, now) {
    const normalized = createProfile(profile);
    if (!normalized.identities.length) return "";        // 没连来源，谈不上检查
    const checks = normalized.identities.map((entry) => entry.lastCheckedAt).filter(Boolean);
    if (!checks.length) return "";                       // 从未检查是常态，不值得每张都喊
    const last = Math.max(...checks);
    const at = Number(now) || Date.now();
    return at - last >= STALE_CHECK_MS ? "stale" : "";
  }

  function lastCheckedAt(profile) {
    const checks = createProfile(profile).identities
      .map((entry) => entry.lastCheckedAt).filter(Boolean);
    return checks.length ? Math.max(...checks) : 0;
  }

  // 卡片上的来源标签按平台去重：同一平台多个账号只占一格，
  // 自定义主页则按标签名区分，否则几个不同的个人站会被合并成一个。
  function dedupeIdentities(profile) {
    const keyOf = (identity) => identity.platform === "website"
      ? `website:${cleanText(identity.label).toLocaleLowerCase()}`
      : identity.platform;
    const seen = new Set();
    const result = [];
    for (const identity of createProfile(profile).identities) {
      const key = keyOf(identity);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(identity);
    }
    return result;
  }

  // 作品数：上万张时收成「1.2 万张」，否则卡片底部这行会被一个长数字挤满。
  // 数不出来（null / 尚未查询）返回空串，让调用方直接省略这块。
  function formatItemCount(count) {
    // null 必须先挡掉：Number(null) 是 0，会把"正在查询"渲染成"0 张"这个假零。
    if (count == null || count === "") return "";
    const value = Number(count);
    if (!Number.isFinite(value) || value < 0) return "";
    return value >= 10000 ? `${(value / 10000).toFixed(1)} 万张` : `${value} 张`;
  }

  function profileForItem(item, folders, profiles) {
    if (!item || !Array.isArray(item.folders)) return null;
    const folderMap = new Map(flattenFolders(folders).map((folder) => [folder.id, folder]));
    const profileMap = new Map();
    for (const profile of profiles || []) {
      for (const folderId of createProfile(profile).folderIds) profileMap.set(folderId, profile);
    }
    for (const directFolderId of item.folders) {
      let folderId = directFolderId;
      const visited = new Set();
      while (folderId && !visited.has(folderId)) {
        visited.add(folderId);
        if (profileMap.has(folderId)) return profileMap.get(folderId);
        const folder = folderMap.get(folderId);
        folderId = folder && folder.parent;
      }
    }
    return null;
  }

  // Danbooru 的 /posts.json 永远返回该画师**最近 N 条**，不区分新旧；
  // lastSeenPostId 才是"上次看到哪儿"的水位线。不拿它过滤的话，
  // 首次检查会把这位画师最近 24 张全部宣布成新收录（实测每张卡都是 24）。
  //
  // 首次检查（没有水位线）的正确行为是**建立基线**：记下最新的 id，
  // 但一条都不标为未读 —— 用户要的是"从现在起有什么新的"，
  // 而不是"这位画师历史上有什么"。
  function applyUpdateBaseline(incoming, lastSeenPostId) {
    const list = normalizeUpdates(incoming);
    const baseline = Number(lastSeenPostId) || 0;
    return list.map((entry) => {
      const id = Number(entry.externalId) || 0;
      const isNew = baseline > 0 && id > baseline;
      return { ...entry, seen: !isNew };
    });
  }

  // 本批里最大的 post id，用作下次检查的水位线。
  function highestPostId(incoming, fallback) {
    return normalizeUpdates(incoming).reduce((max, entry) => {
      const id = Number(entry.externalId) || 0;
      return id > max ? id : max;
    }, Number(fallback) || 0);
  }

  function mergeUpdates(existing, incoming) {
    const byId = new Map(normalizeUpdates(existing).map((entry) => [entry.id, entry]));
    for (const entry of normalizeUpdates(incoming)) {
      const previous = byId.get(entry.id);
      byId.set(entry.id, previous ? { ...entry, seen: previous.seen, savedToEagle: previous.savedToEagle } : entry);
    }
    return normalizeUpdates(Array.from(byId.values()));
  }

  // 抽屉的编辑内容与后台检查都可能在同一段时间内改同一份档案。
  // 这里明确划分所有权：草稿拥有可编辑的身份、别名、备注与外观；
  // 已存档案拥有运行态（收件箱、水位线、检查错误与已忽略建议）。
  // 这样保存草稿不会把检查期间刚写入的运行态倒退回旧快照。
  function mergeProfileRuntime(draftInput, storedInput) {
    const draft = createProfile(draftInput);
    const stored = createProfile(storedInput);
    const storedById = new Map(stored.identities.map((identity) => [identity.id, identity]));
    const identities = draft.identities.map((identity) => {
      const current = storedById.get(identity.id);
      // 用户将同一个来源改绑到另一条外部身份时，不能带走旧身份的水位线。
      if (!current || current.platform !== identity.platform || current.externalId !== identity.externalId) {
        return identity;
      }
      return normalizeIdentity({
        ...identity,
        lastCheckedAt: current.lastCheckedAt,
        lastSeenPostId: current.lastSeenPostId,
        lastError: current.lastError
      });
    });
    return createProfile({
      ...draft,
      identities,
      updates: stored.updates,
      ignoredSuggestions: normalizeSuggestionKeys([
        ...draft.ignoredSuggestions,
        ...stored.ignoredSuggestions
      ])
    });
  }

  function formatDate(timestamp) {
    const value = Number(timestamp) || Date.parse(timestamp);
    if (!value) return "—";
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(new Date(value));
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  return {
    PROFILE_VERSION,
    DESCRIPTION_HEADER,
    PLATFORM_LABELS,
    cleanText,
    createId,
    unique,
    normalizeAliases,
    decodeHtmlEntities,
    stripHtmlToText,
    looksLikeHtml,
    trimUrlTail,
    hrefsFromHtml,
    normalizeUrl,
    platformForUrl,
    labelForPlatform,
    labelForUrl,
    normalizeAvatar,
    normalizeCardAppearance,
    normalizeCardTheme,
    migrateScrimColor,
    SCRIM_COLOR,
    normalizeIdentity,
    normalizeIdentities,
    normalizeArtistCommentary,
    normalizeUpdate,
    normalizeUpdates,
    normalizeSuggestionKeys,
    suggestionKey,
    createProfile,
    profileLinks,
    extractLinksFromText,
    buildDescription,
    searchText,
    matchProfile,
    profileHasPlatform,
    identityForPlatform,
    danbooruTagFromUrl,
    dedupeIdentities,
    formatItemCount,
    avatarHue,
    cardStatusLevel,
    lastCheckedAt,
    STALE_CHECK_MS,
    flattenFolders,
    folderDepths,
    profileForItem,
    mergeUpdates,
    mergeProfileRuntime,
    applyUpdateBaseline,
    highestPostId,
    formatDate,
    escapeHtml
  };
});
