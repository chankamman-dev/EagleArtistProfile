(function initArtistLibraryAudit(root, factory) {
  const core = root.ArtistProfileCore
    || (typeof require === "function" ? require("./core.js") : null);
  const api = factory(core);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryAudit = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createAudit(core) {
  "use strict";

  function itemArtistTags(item) {
    const name = core.cleanText(item && item.name);
    const parts = name.split(",");
    if (!/^\d{4,}$/.test(parts[0] || "") || !parts[1]) return [];
    return core.unique(parts[1].split("+")
      .map((tag) => core.cleanText(tag))
      .filter((tag) => tag && tag !== "unknown"));
  }

  function rankArtistTags(items) {
    const counts = new Map();
    let parsedItems = 0;
    for (const item of Array.isArray(items) ? items : []) {
      const tags = itemArtistTags(item);
      if (!tags.length) continue;
      parsedItems += 1;
      for (const tag of tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    return Array.from(counts, ([tag, count]) => ({
      tag,
      count,
      confidence: parsedItems ? count / parsedItems : 0
    })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }

  function sameUrl(a, b) {
    return core.normalizeUrl(a).toLocaleLowerCase() === core.normalizeUrl(b).toLocaleLowerCase();
  }

  function identitySuggestion(identity, folderName) {
    return {
      id: `identity:${identity.platform}:${identity.profileUrl}`,
      kind: "identity",
      label: `添加 ${identity.label} 主页`,
      value: identity,
      evidence: `${folderName || "文件夹"}说明中已有该链接`
    };
  }

  // 只接受账号主页。作品页、搜索、登录地址不构成画师证据。
  function account(value) {
    let url;
    try { url = new URL(value); } catch (_) { return null; }
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return null;
    const host = url.hostname.replace(/^www\./, "");
    const path = url.pathname.replace(/\/+$/, "");
    const handle = path.slice(1);
    if (["x.com", "twitter.com", "mobile.twitter.com"].includes(host)
        && /^[a-z0-9_]{1,15}$/i.test(handle)
        && !/^(home|intent|i|search|login|settings|explore|messages|notifications|share|hashtag|compose|tos|privacy|signup|logout|account)$/i.test(handle)) {
      return "https://x.com/" + handle.toLowerCase();
    }
    if (host === "pixiv.net" && /^\/(?:[a-z]{2}\/)?users\/\d+$/.test(path)) return "https://www.pixiv.net/users/" + path.split("/").pop();
    if (host === "space.bilibili.com" && /^\/\d+$/.test(path)) return "https://space.bilibili.com" + path;
    if (host === "weibo.com" && /^\/u\/\d+$/.test(path)) return "https://weibo.com" + path;
    return null;
  }

  function publicSources(profile) {
    const direct = [], linked = [];
    for (const identity of profile.identities) {
      if (identity.status !== "confirmed") continue;
      direct.push(account(identity.profileUrl));
      if (identity.platform === "danbooru" && identity.externalId) linked.push(...identity.associatedUrls.map(account));
    }
    const accounts = core.unique([...direct, ...linked].filter(Boolean));
    return accounts.map(profileUrl => core.normalizeIdentity({profileUrl}))
      .filter(source => {
        const samePlatform = url => core.platformForUrl(url) === source.platform;
        const bound = core.unique(direct.filter(Boolean).filter(samePlatform));
        return bound.length ? bound.length === 1 && bound[0] === source.profileUrl
          : accounts.filter(samePlatform).length === 1;
      })
      .sort((a,b) => Number(b.platform === "x") - Number(a.platform === "x"));
  }

  function nameKey(value) {
    return core.cleanText(value).normalize("NFKC").toLowerCase().replace(/^@/, "").replace(/[\s_]+/g, "_");
  }

  // 每轮建立一次反向索引；同名、同账号或不同证据指向不同档案时不自动选胜者。
  function matchFolders(profiles, folders) {
    const owners = new Map(), occupied = new Set(), matches = new Map();
    function add(key, id) {
      if (!key) return;
      if (!owners.has(key)) owners.set(key, new Set());
      owners.get(key).add(id);
    }
    for (const input of profiles) {
      const profile = core.createProfile(input);
      profile.folderIds.forEach(id => occupied.add(id));
      const names = [profile.displayName, ...profile.aliases];
      for (const identity of profile.identities) {
        if (identity.status === "confirmed") names.push(identity.canonicalName, identity.handle);
      }
      for (const source of publicSources(profile)) {
        add(source.profileUrl, profile.id);
        if (source.platform === "x") names.push(source.profileUrl.split("/").pop());
      }
      for (const name of names) add(nameKey(name), profile.id);
    }
    for (const folder of folders) {
      if (occupied.has(folder.id) || !folder.name) continue;
      const urls = core.extractLinksFromText(folder.description || "").identities.map(i => account(i.profileUrl)).filter(Boolean);
      const keys = [nameKey(folder.name), ...urls];
      const ids = new Set(keys.flatMap(key => [...(owners.get(key) || [])]));
      if (ids.size !== 1 || urls.some(url => !owners.has(url))) continue;
      const [profileId] = ids;
      const suggestion = { id: "folder:" + folder.id, kind:"folder", value:folder.id,
        label: "关联文件夹「" + folder.name + "」",
        evidence: (urls.length ? "主页一致：" + urls.join("、") : "名称唯一匹配画师名、别名或账号") + " · 仅追加关联，不移动作品" };
      if (!matches.has(profileId)) matches.set(profileId, []);
      matches.get(profileId).push(suggestion);
    }
    return matches;
  }

  function auditProfile(profileInput, folders, items, matches) {
    const profile = core.createProfile(profileInput);
    const folderList = Array.isArray(folders) ? folders.filter(Boolean) : [];
    const itemList = Array.isArray(items) ? items : [];
    const suggestions = [...(matches?.get(profile.id) || [])];
    const gaps = [];
    const existingUrls = profile.identities.map((entry) => entry.profileUrl).filter(Boolean);

    for (const folder of folderList) {
      const extracted = core.extractLinksFromText(folder.description || "");
      for (const identity of extracted.identities) {
        const canonical = account(identity.profileUrl);
        if (!identity.profileUrl || existingUrls.some(url => sameUrl(url, identity.profileUrl)
            || (canonical && account(url) === canonical))) continue;
        if (identity.platform === "x" && (!canonical || existingUrls.some(url => core.platformForUrl(url) === "x"))) {
          gaps.push({kind:"conflict", label:"X 链接不是账号主页或与已有账号冲突，请手动核对：" + identity.profileUrl});
          continue;
        }
        existingUrls.push(identity.profileUrl);
        suggestions.push(identitySuggestion(identity, folder.name));
      }
    }

    const dan = core.identityForPlatform(profile, "danbooru");
    const verified = dan?.status === "confirmed" && dan.externalId;
    if (verified) {
      for (const source of publicSources(profile)) {
        if (existingUrls.some(url => account(url) === source.profileUrl)) continue;
        suggestions.push({ ...identitySuggestion(source), evidence: "Danbooru 关联主页 · " + source.profileUrl });
        existingUrls.push(source.profileUrl);
      }
    }
    const names = core.unique(folderList.map((folder) => folder.name));
    for (const name of names) {
      const known = [profile.displayName, ...profile.aliases]
        .some((entry) => core.cleanText(entry).toLocaleLowerCase() === name.toLocaleLowerCase());
      if (!known) suggestions.push({
        id: `alias:folder:${name}`,
        kind: "alias",
        label: `加入别名「${name}」`,
        value: name,
        evidence: "来自已关联的 Eagle 文件夹名称"
      });
    }

    if (verified) {
      const known = new Set([profile.displayName, ...profile.aliases, ...names].map(nameKey));
      for (const alias of [dan.canonicalName, ...dan.aliases]) {
        const key = nameKey(alias);
        if (!key || known.has(key) || /^https?:/i.test(alias)) continue;
        known.add(key);
        suggestions.push({ id: "alias:dan:" + key, kind: "alias", value: alias,
          label: "加入别名「" + alias + "」", evidence: "来自已确认的 Danbooru 画师 #" + dan.externalId });
        if (suggestions.filter(s => s.id.startsWith("alias:dan:")).length >= 5) break;
      }
    }
    const ranked = rankArtistTags(itemList);
    const parsedItems = itemList.filter((item) => itemArtistTags(item).length).length;
    const primary = ranked[0];
    // 多位画师并列第一时不能靠字母顺序替用户做身份判断。
    const hasUniquePrimary = primary && (!ranked[1] || primary.count > ranked[1].count);
    if (hasUniquePrimary && primary.count >= 2 && primary.confidence >= 0.5) {
      const alreadyAlias = [profile.displayName, ...profile.aliases]
        .some((entry) => core.cleanText(entry).toLocaleLowerCase() === primary.tag.toLocaleLowerCase());
      if (!alreadyAlias) suggestions.push({
        id: `alias:file:${primary.tag}`,
        kind: "alias",
        label: `加入别名「${primary.tag}」`,
        value: primary.tag,
        evidence: `${primary.count} / ${parsedItems} 个可解析文件名指向该标签`,
        confidence: primary.confidence
      });
      if (!core.identityForPlatform(profile, "danbooru")) suggestions.push({
        id: `danbooru:${primary.tag}`,
        kind: "danbooru",
        label: `验证 Danbooru「${primary.tag}」`,
        value: primary.tag,
        evidence: `${primary.count} 个 Grabber 文件名提供相同画师标签`,
        confidence: primary.confidence
      });
    }

    if (!profile.avatar) {
      const representative = itemList.find((item) => item && (item.thumbnailURL || item.fileURL));
      if (representative) suggestions.push({
        id: `avatar:${representative.id || representative.fileURL || representative.thumbnailURL}`,
        kind: "avatar",
        label: "使用代表图制作头像",
        value: representative.fileURL || representative.thumbnailURL,
        itemId: core.cleanText(representative.id),
        evidence: "来自该画师现有图库；需要你主动确认"
      });
      else gaps.push({ kind: "avatar", label: "缺少头像，且文件夹中没有可用代表图" });
    }

    if (!profile.identities.length) gaps.push({ kind: "identity", label: "尚未连接任何公开来源" });
    if (!core.identityForPlatform(profile, "danbooru") && !suggestions.some((entry) => entry.kind === "danbooru")) {
      gaps.push({ kind: "danbooru", label: "未绑定 Danbooru，现有文件名也没有形成可靠候选" });
    }

    const ignored = new Set(profile.ignoredSuggestions || []);
    const seen = new Set();
    const visibleSuggestions = suggestions.filter(suggestion => {
      const key = suggestion.kind === "alias" ? "alias:" + nameKey(suggestion.value) : suggestion.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return !ignored.has(core.suggestionKey(suggestion));
    });

    return {
      profileId: profile.id,
      displayName: profile.displayName,
      scannedItems: itemList.length,
      parsedItems,
      suggestions: visibleSuggestions,
      gaps,
      topTags: ranked.slice(0, 3)
    };
  }

  function summarize(results) {
    const list = Array.isArray(results) ? results : [];
    return {
      profiles: list.length,
      actionableProfiles: list.filter((entry) => entry.suggestions.length).length,
      suggestions: list.reduce((sum, entry) => sum + entry.suggestions.length, 0),
      gaps: list.reduce((sum, entry) => sum + entry.gaps.length, 0),
      scannedItems: list.reduce((sum, entry) => sum + entry.scannedItems, 0)
    };
  }

  return { itemArtistTags, rankArtistTags, auditProfile, summarize, matchFolders, publicSources, account };
});
