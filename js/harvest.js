(function initArtistLibraryHarvest(root, factory) {
  const core = root.ArtistProfileCore
    || (typeof require === "function" ? require("./core.js") : null);
  const api = factory(core);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryHarvest = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createHarvest(core) {
  "use strict";

  // 用户现有图库是用 Grabber 采集的，文件名格式为：
  //   <danbooru post id>,<画师>,<作品>,<角色>
  // 例：10148208,naruto_maki_(naruto05),girls_band_cry,ebizuka_tomo+rupa_(girls_band_cry)
  // 已核对三条真实素材，id 与 Danbooru 上的 artist/copyright/尺寸/格式完全一致。
  //
  // 关键：这些素材的 url 与 tags 字段都是**空的**，标签写在 annotation 里。
  // 所以判重必须解析文件名，用 url 反查会一条都命中不了。
  const UNKNOWN = "unknown";
  const RATINGS = ["general", "sensitive", "questionable", "explicit"];

  function tagList(value) {
    return String(value == null ? "" : value).split(/\s+/).filter(Boolean);
  }

  function joinTags(value) {
    const list = tagList(value);
    return list.length ? list.join("+") : UNKNOWN;
  }

  // Windows 文件名禁用字符；Danbooru 标签里偶尔出现 : 和 ?
  function safeFileSegment(value) {
    return String(value == null ? "" : value)
      .replace(/[\\/:*?"<>|]/g, "_")
      .replace(/\s+/g, "_")
      .trim();
  }

  function postIdFromItemName(name) {
    const match = /^(\d{4,})\s*,/.exec(String(name == null ? "" : name).trim());
    return match ? match[1] : "";
  }

  // 兼容两种来源：Grabber 命名的旧素材，以及本插件写入 url 的新素材。
  function knownPostIds(items) {
    const ids = new Set();
    for (const item of Array.isArray(items) ? items : []) {
      if (!item) continue;
      const fromName = postIdFromItemName(item.name);
      if (fromName) ids.add(fromName);
      const fromUrl = /danbooru\.donmai\.us\/posts\/(\d+)/i.exec(String(item.url || ""));
      if (fromUrl) ids.add(fromUrl[1]);
    }
    return ids;
  }

  function buildFileName(post) {
    return [
      String(post.id),
      safeFileSegment(joinTags(post.tag_string_artist)),
      safeFileSegment(joinTags(post.tag_string_copyright)),
      safeFileSegment(joinTags(post.tag_string_character))
    ].join(",");
  }

  function tagAnnotation(post) {
    return [
      ...tagList(post.tag_string_general),
      ...tagList(post.tag_string_artist),
      ...tagList(post.tag_string_character),
      ...tagList(post.tag_string_copyright),
      ...tagList(post.tag_string_meta)
    ].join(",");
  }

  function composeAnnotation(tags, commentaryInput, sourceUrl) {
    const commentary = core.normalizeArtistCommentary(commentaryInput);
    const sections = [String(tags || "").trim()];
    if (commentary.originalTitle) sections.push(`【作者原始标题】\n${commentary.originalTitle}`);
    if (commentary.originalDescription) sections.push(`【作者原始简介】\n${commentary.originalDescription}`);
    if (commentary.translatedTitle) sections.push(`【翻译标题】\n${commentary.translatedTitle}`);
    if (commentary.translatedDescription) sections.push(`【翻译简介】\n${commentary.translatedDescription}`);
    if (sourceUrl) sections.push(`【原始来源】\n${core.normalizeUrl(sourceUrl)}`);
    return sections.filter(Boolean).join("\n\n");
  }

  // 与 Grabber 保持一致：标签仍在注释首段逗号连接，后续追加作者原文与来源。
  // 这样既保留旧库的检索习惯，也不会在下载时丢失作品语境。
  function buildAnnotation(post) {
    return composeAnnotation(
      tagAnnotation(post),
      post.artist_commentary || post.commentary,
      post.source
    );
  }

  // Danbooru 的检索语法：画师标签 + metatag。实测 score/rating/排除标签
  // 都可以叠加，没有撞上匿名用户的标签数限制。
  function buildTagQuery(canonicalName, options) {
    const config = options || {};
    const parts = [core.cleanText(canonicalName)];
    const minScore = Number(config.minScore);
    if (Number.isFinite(minScore) && minScore > 0) parts.push(`score:>=${Math.round(minScore)}`);
    const ratings = (Array.isArray(config.ratings) ? config.ratings : [])
      .filter((value) => RATINGS.includes(value));
    if (ratings.length === 1) parts.push(`rating:${ratings[0]}`);
    for (const tag of core.unique(config.excludeTags || [])) {
      parts.push(`-${tag.replace(/^-+/, "").replace(/\s+/g, "_")}`);
    }
    return parts.filter(Boolean).join(" ");
  }

  function normalizeCandidate(post) {
    const id = String(post && post.id ? post.id : "");
    if (!id) return null;
    const downloadUrl = core.normalizeUrl(post.file_url || post.large_file_url || "");
    if (!downloadUrl) return null;
    const tags = tagAnnotation(post);
    const commentary = core.normalizeArtistCommentary(post.artist_commentary || post.commentary);
    const artistTags = tagList(post.tag_string_artist);
    const generalTags = tagList(post.tag_string_general);
    const characterTags = tagList(post.tag_string_character);
    const workTags = tagList(post.tag_string_copyright);
    const metaTags = tagList(post.tag_string_meta);
    return {
      id,
      pageUrl: `https://danbooru.donmai.us/posts/${id}`,
      downloadUrl,
      previewUrl: core.normalizeUrl(post.preview_file_url || post.large_file_url || ""),
      // 看大图用 sample（large_file_url）而不是原图：原图动辄几 MB，
      // 只为"点开看清楚"没必要整张拉下来。下载仍走 downloadUrl。
      sampleUrl: core.normalizeUrl(post.large_file_url || post.file_url || ""),
      fileName: buildFileName(post),
      ext: core.cleanText(post.file_ext),
      width: Number(post.image_width) || 0,
      height: Number(post.image_height) || 0,
      fileSize: Number(post.file_size) || 0,
      score: Number(post.score) || 0,
      rating: core.cleanText(post.rating),
      createdAt: core.cleanText(post.created_at),
      sourceUrl: core.normalizeUrl(post.source),
      artistTags,
      generalTags,
      characterTags,
      workTags,
      metaTags,
      tagAnnotation: tags,
      commentary,
      detailsLoaded: Boolean(post.details_loaded || post.detailsLoaded),
      annotation: composeAnnotation(tags, commentary, post.source)
    };
  }

  function withArtistCommentary(candidateInput, commentaryInput) {
    const candidate = candidateInput && typeof candidateInput === "object" ? candidateInput : {};
    const commentary = core.normalizeArtistCommentary(commentaryInput);
    return {
      ...candidate,
      commentary,
      detailsLoaded: true,
      annotation: composeAnnotation(candidate.tagAnnotation || candidate.annotation, commentary, candidate.sourceUrl)
    };
  }

  // 更新收件箱与主动采集共用同一种候选载荷。这样从收件箱保存时，
  // 文件名、annotation、website 与判重口径都不会形成第二套规则。
  function candidateFromUpdate(update, artistTag) {
    const source = update && typeof update === "object" ? update : {};
    return normalizeCandidate({
      id: source.externalId,
      file_url: source.imageUrl,
      large_file_url: source.imageUrl,
      preview_file_url: source.previewUrl,
      source: source.sourceUrl,
      created_at: source.indexedAt || source.publishedAt,
      file_ext: source.fileExt,
      file_size: source.fileSize,
      image_width: source.width,
      image_height: source.height,
      score: source.score,
      rating: source.rating,
      details_loaded: source.detailsLoaded,
      artist_commentary: source.commentary,
      tag_string_general: (source.generalTags || []).join(" "),
      tag_string_artist: (source.artistTags || []).join(" ") || core.cleanText(artistTag),
      tag_string_character: (source.characterTags || []).join(" "),
      tag_string_copyright: (source.workTags || []).join(" "),
      tag_string_meta: (source.metaTags || []).join(" ")
    });
  }

  // 只保留"库里还没有"的作品。knownIds 同时包含
  // 已存在于 Eagle 文件夹的、以及本插件此前下载过的。
  function selectNewCandidates(posts, knownIds) {
    const known = knownIds instanceof Set ? knownIds : new Set(knownIds || []);
    const seen = new Set();
    const result = [];
    for (const post of Array.isArray(posts) ? posts : []) {
      const candidate = normalizeCandidate(post);
      if (!candidate || known.has(candidate.id) || seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      result.push(candidate);
    }
    return result;
  }

  function summarize(candidates) {
    const list = Array.isArray(candidates) ? candidates : [];
    return {
      count: list.length,
      totalBytes: list.reduce((sum, entry) => sum + (Number(entry.fileSize) || 0), 0)
    };
  }

  function formatBytes(bytes) {
    const value = Number(bytes);
    if (!Number.isFinite(value) || value <= 0) return "";
    const units = ["KB", "MB", "GB"];
    let scaled = value / 1024;
    let index = 0;
    while (scaled >= 1024 && index < units.length - 1) {
      scaled /= 1024;
      index += 1;
    }
    return `${scaled >= 100 ? Math.round(scaled) : Number(scaled.toFixed(1))} ${units[index]}`;
  }

  // 写进 Eagle 的载荷。website 存 Danbooru 条目页，
  // 让以后的判重不必再依赖文件名。
  function buildEaglePayload(candidate, folderId) {
    return {
      url: candidate.downloadUrl,
      name: candidate.fileName,
      website: candidate.pageUrl,
      annotation: candidate.annotation,
      folders: folderId ? [folderId] : [],
      tags: []
    };
  }

  // ---- 下载队列 ----
  // download 由调用方注入（生产环境是 eagle.item.addFromURL，测试里是桩），
  // 队列本身不碰 Eagle API，因此可以完整测试。
  const QUEUE_STATUS = ["pending", "running", "done", "failed", "canceled"];

  function createDownloadQueue(options) {
    const config = options || {};
    const download = config.download;
    const onChange = typeof config.onChange === "function" ? config.onChange : () => {};
    const wait = config.wait || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    let concurrency = Math.min(Math.max(Number(config.concurrency) || 1, 1), 5);
    let delayMs = Math.max(Number(config.delayMs) || 0, 0);

    const entries = [];
    let running = false;
    let canceled = false;

    function snapshot() {
      const counts = { pending: 0, running: 0, done: 0, failed: 0, canceled: 0 };
      for (const entry of entries) counts[entry.status] += 1;
      return {
        entries: entries.map((entry) => ({ ...entry })),
        counts,
        total: entries.length,
        active: running,
        finished: !running && counts.pending === 0 && counts.running === 0
      };
    }

    function emit() {
      onChange(snapshot());
    }

    function add(candidates, folderId) {
      const existing = new Set(entries.map((entry) => entry.candidate.id));
      for (const candidate of Array.isArray(candidates) ? candidates : []) {
        if (!candidate || existing.has(candidate.id)) continue;
        existing.add(candidate.id);
        // 目标属于任务，不能在执行（或重试）时再读当前选择。
        entries.push({ candidate, folderId, status: "pending", error: "", startedAt: 0, finishedAt: 0 });
      }
      emit();
      return snapshot();
    }

    async function runOne(entry) {
      entry.status = "running";
      entry.startedAt = Date.now();
      emit();
      try {
        await download(entry.candidate, entry.folderId);
        entry.status = "done";
      } catch (error) {
        // 单条失败不中断整批：记录原因，最后统一汇报。
        entry.status = "failed";
        entry.error = (error && error.message) || String(error);
      }
      entry.finishedAt = Date.now();
      emit();
    }

    async function worker() {
      for (;;) {
        if (canceled) return;
        const entry = entries.find((item) => item.status === "pending");
        if (!entry) return;
        await runOne(entry);
        if (delayMs && !canceled) await wait(delayMs);
      }
    }

    async function start() {
      if (running) return snapshot();
      if (!entries.some((entry) => entry.status === "pending")) return snapshot();
      running = true;
      canceled = false;
      emit();
      const workers = [];
      for (let index = 0; index < concurrency; index += 1) workers.push(worker());
      await Promise.all(workers);
      running = false;
      if (canceled) {
        for (const entry of entries) {
          if (entry.status === "pending") entry.status = "canceled";
        }
      }
      emit();
      return snapshot();
    }

    function cancel() {
      canceled = true;
      for (const entry of entries) {
        if (entry.status === "pending") entry.status = "canceled";
      }
      emit();
    }

    function retryFailed() {
      let count = 0;
      for (const entry of entries) {
        if (entry.status === "failed" || entry.status === "canceled") {
          entry.status = "pending";
          entry.error = "";
          count += 1;
        }
      }
      emit();
      return count;
    }

    function clearFinished() {
      for (let index = entries.length - 1; index >= 0; index -= 1) {
        if (entries[index].status === "done") entries.splice(index, 1);
      }
      emit();
    }

    function configure(next) {
      const value = next || {};
      if (value.concurrency != null) {
        concurrency = Math.min(Math.max(Number(value.concurrency) || 1, 1), 5);
      }
      if (value.delayMs != null) delayMs = Math.max(Number(value.delayMs) || 0, 0);
      return { concurrency, delayMs };
    }

    return {
      add, start, cancel, retryFailed, clearFinished, configure, snapshot,
      get settings() { return { concurrency, delayMs }; }
    };
  }

  return {
    UNKNOWN,
    RATINGS,
    QUEUE_STATUS,
    createDownloadQueue,
    tagList,
    joinTags,
    safeFileSegment,
    postIdFromItemName,
    knownPostIds,
    buildFileName,
    tagAnnotation,
    composeAnnotation,
    buildAnnotation,
    buildTagQuery,
    normalizeCandidate,
    withArtistCommentary,
    candidateFromUpdate,
    selectNewCandidates,
    summarize,
    formatBytes,
    buildEaglePayload
  };
});
