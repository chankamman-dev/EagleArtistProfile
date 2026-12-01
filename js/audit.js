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

  function auditProfile(profileInput, folders, items) {
    const profile = core.createProfile(profileInput);
    const folderList = Array.isArray(folders) ? folders.filter(Boolean) : [];
    const itemList = Array.isArray(items) ? items : [];
    const suggestions = [];
    const gaps = [];
    const existingUrls = profile.identities.map((entry) => entry.profileUrl).filter(Boolean);

    for (const folder of folderList) {
      const extracted = core.extractLinksFromText(folder.description || "");
      for (const identity of extracted.identities) {
        if (!identity.profileUrl || existingUrls.some((url) => sameUrl(url, identity.profileUrl))) continue;
        existingUrls.push(identity.profileUrl);
        suggestions.push(identitySuggestion(identity, folder.name));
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
    const visibleSuggestions = suggestions.filter((suggestion) => !ignored.has(core.suggestionKey(suggestion)));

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

  return { itemArtistTags, rankArtistTags, auditProfile, summarize };
});
