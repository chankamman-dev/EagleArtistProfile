(function initArtistLibraryConnectors(root, factory) {
  const core = root.ArtistProfileCore
    || (typeof require === "function" ? require("./core.js") : null);
  const api = factory(core);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistLibraryConnectors = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createConnectors(core) {
  "use strict";

  const DANBOORU_ORIGIN = "https://danbooru.donmai.us";
  const USER_AGENT = "EagleArtistLibrary/0.8.2";

  // Danbooru 的慢查询会返回 500 + ActiveRecord::QueryCanceled。
  // 这类错误重试无益，且要给用户一句能看懂的话。
  function describeFailure(status, body) {
    const timedOut = /QueryCanceled|database timed out/i.test(String(body || ""));
    const message = status === 429
      ? "Danbooru 请求过于频繁，请稍后重试。"
      : timedOut
        ? "Danbooru 查询超时：这次搜索对服务器负担过大，请换更完整的画师名再试。"
        : `Danbooru 请求失败（${status}）。`;
    const error = new Error(message);
    error.status = status;
    error.queryTimeout = timedOut;
    return error;
  }

  function buildUrl(path, params) {
    const url = new URL(path, DANBOORU_ORIGIN);
    for (const [key, value] of Object.entries(params || {})) {
      if (value !== "" && value != null) url.searchParams.set(key, String(value));
    }
    return url.href;
  }

  function nodeRequestJson(url) {
    return new Promise((resolve, reject) => {
      const https = require("https");
      const request = https.get(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": USER_AGENT
        }
      }, (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => { body += chunk; });
        response.on("end", () => {
          const status = Number(response.statusCode) || 0;
          if (status < 200 || status >= 300) {
            reject(describeFailure(status, body));
            return;
          }
          try {
            resolve(JSON.parse(body));
          } catch (_) {
            reject(new Error("Danbooru 返回了无法解析的数据。"));
          }
        });
      });
      request.setTimeout(20000, () => request.destroy(new Error("Danbooru 请求超时。")));
      request.on("error", reject);
    });
  }

  function decodeHtmlAttribute(value) {
    return String(value || "")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">");
  }

  // 不针对某个站点写脆弱的 DOM 选择器，只读取网页公开声明的预览图元数据。
  // X / 微博若返回登录页或不公开元数据，调用方会明确提示改走 EagleDrop。
  function avatarUrlFromHtml(html, pageUrl) {
    const preferred = ["og:image", "og:image:url", "twitter:image", "twitter:image:src"];
    const found = new Map();
    for (const tag of String(html || "").match(/<meta\b[^>]*>/gi) || []) {
      const attrs = {};
      const pattern = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
      let match = pattern.exec(tag);
      while (match) {
        attrs[match[1].toLocaleLowerCase()] = decodeHtmlAttribute(match[2] || match[3] || match[4] || "");
        match = pattern.exec(tag);
      }
      const key = String(attrs.property || attrs.name || "").toLocaleLowerCase();
      if (key && attrs.content) found.set(key, attrs.content);
    }
    for (const key of preferred) {
      if (!found.has(key)) continue;
      try {
        const url = new URL(found.get(key), pageUrl).href;
        if (/^https?:\/\//i.test(url)) return url;
      } catch (_) { /* 换下一个候选 */ }
    }
    return "";
  }

  function nodeRequestText(url, redirects, restrictHost) {
    const remaining = redirects == null ? 3 : redirects;
    return new Promise((resolve, reject) => {
      try {
        const transport = String(url).startsWith("http:") ? require("http") : require("https");
        const request = transport.get(url, {
          headers: {
            Accept: "text/html,application/xhtml+xml",
            "Accept-Encoding": "identity",
            "User-Agent": "Mozilla/5.0 EagleArtistLibrary/0.6.1"
          }
        }, (response) => {
          const status = Number(response.statusCode) || 0;
          const location = response.headers.location;
          if (status >= 300 && status < 400 && location && remaining > 0) {
            response.resume();
            try {
              const target = new URL(location, url);
              if (restrictHost && (target.origin !== restrictHost || target.username || target.password ||
                  target.pathname !== new URL(url).pathname)) throw new Error("来源跳转至其他页面，已跳过。");
              nodeRequestText(target.href, remaining - 1, restrictHost).then(resolve, reject);
            } catch (error) { reject(error); }
            return;
          }
          if (status < 200 || status >= 300) {
            response.resume();
            reject(new Error(`来源页面返回 ${status}。`));
            return;
          }
          let body = "";
          response.setEncoding("utf8");
          response.on("data", (chunk) => {
            if (body.length < 2 * 1024 * 1024) body += chunk;
            else request.destroy(new Error("来源页面过大。"));
          });
          response.on("error", reject);
          response.on("end", () => resolve(body));
        });
        request.setTimeout(15000, () => request.destroy(new Error("读取来源页面超时。")));
        request.on("error", reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  // 自动获取只允许已识别的公开主页和对应图片域，不跟随登录页，不发送账号凭据。
  function acceptsAvatar(platform, value) {
    let url;
    try { url = new URL(value); } catch (_) { return false; }
    if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
    const host = url.hostname;
    if (platform === "x") return host === "pbs.twimg.com" && url.pathname.startsWith("/profile_images/");
    if (platform === "pixiv") return host === "i.pximg.net" && url.pathname.includes("/user-profile/");
    if (platform === "bilibili") return host.endsWith(".hdslb.com") && url.pathname.includes("/bfs/face/");
    return platform === "weibo" && host.endsWith(".sinaimg.cn") && /\/crop\.|\/orj360\/|\/large\//.test(url.pathname);
  }

  async function publicAvatar(source, loadText = nodeRequestText) {
    const url = new URL(source.profileUrl);
    const hosts = { x:"x.com", pixiv:"www.pixiv.net", bilibili:"space.bilibili.com", weibo:"weibo.com" };
    if (url.origin !== "https://" + hosts[source.platform] || url.username || url.password) throw new Error("不支持该公开来源。");
    const html = await loadText(url.href, 2, url.origin);
    const image = avatarUrlFromHtml(html, url.href);
    if (!acceptsAvatar(source.platform, image)) throw new Error("未公开可验证的头像，可能需要登录。");
    return image;
  }

  async function resolveProfileAvatar(identity, options) {
    const source = core.normalizeIdentity(identity);
    if (!source.profileUrl) throw new Error("来源缺少主页地址。");
    const config = options || {};
    const loadText = config.loadText || nodeRequestText;
    const html = await loadText(source.profileUrl);
    const url = avatarUrlFromHtml(html, source.profileUrl);
    if (!url) {
      throw new Error("该来源页面没有公开头像元数据；X、微博通常需要浏览器登录态。");
    }
    return { url, platform: source.platform, profileUrl: source.profileUrl };
  }

  async function requestJsonOnce(path, params, fetchImpl) {
    const url = buildUrl(path, params);
    if (!fetchImpl && typeof require === "function") return nodeRequestJson(url);
    const requester = fetchImpl || fetch;
    const response = await requester(url, {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw describeFailure(response.status, body);
    }
    return response.json();
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function requestJson(path, params, fetchImpl) {
    let lastError;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await requestJsonOnce(path, params, fetchImpl);
      } catch (error) {
        lastError = error;
        // 数据库查询超时重试没有意义：同一条慢查询只会再超时一次，
        // 白白把一次失败拖成一分钟。直接抛给调用方。
        if (error.queryTimeout) throw error;
        const retryableStatus = [429, 500, 502, 503].includes(Number(error.status));
        const retryableCode = ["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(error.code);
        if (attempt === 2 || (!retryableStatus && !retryableCode)) throw error;
        await wait(attempt === 0 ? 400 : 1000);
      }
    }
    throw lastError;
  }

  function artistCandidate(raw) {
    return {
      externalId: String(raw.id),
      canonicalName: core.cleanText(raw.name),
      aliases: core.normalizeAliases(raw.other_names),
      groupName: core.cleanText(raw.group_name),
      isDeleted: Boolean(raw.is_deleted),
      profileUrl: `${DANBOORU_ORIGIN}/artists/${raw.id}`
    };
  }

  // Danbooru 的 search[any_name_matches] 带通配符会全表扫描，
  // 实测三次里两次返回 500 ActiveRecord::QueryCanceled（数据库超时），
  // 且重试只会连撞三次超时。autocomplete 是官方为此提供的索引接口，
  // 先用它拿到规范标签名，再按精确名取完整画师记录。
  async function suggestArtistNames(query, fetchImpl) {
    const text = core.cleanText(query).replace(/\*/g, "");
    if (!text) return [];
    const data = await requestJson("/autocomplete.json", {
      "search[query]": text,
      "search[type]": "artist",
      limit: 10
    }, fetchImpl);
    return (Array.isArray(data) ? data : [])
      .map((entry) => core.cleanText(entry && (entry.value || entry.label)))
      .filter(Boolean);
  }

  async function artistsByExactName(name, fetchImpl) {
    const data = await requestJson("/artists.json", {
      "search[name]": name,
      limit: 1
    }, fetchImpl);
    return (Array.isArray(data) ? data : []).map(artistCandidate);
  }

  async function searchArtists(query, fetchImpl, options) {
    const config = options || {};
    const names = await suggestArtistNames(query, fetchImpl);
    if (!names.length) return [];
    const limit = Math.min(Math.max(Number(config.limit) || 5, 1), 10);
    const candidates = [];
    // 逐个取详情，串行以免同时压 Danbooru；拿满就停。
    for (const name of names) {
      if (candidates.length >= limit) break;
      try {
        const matched = await artistsByExactName(name, fetchImpl);
        if (matched.length) candidates.push(matched[0]);
      } catch (error) {
        // 单条详情失败不该让整次搜索失败，跳过即可。
        if (!candidates.length && names.indexOf(name) === names.length - 1) throw error;
      }
    }
    return candidates;
  }

  async function getArtist(artistId, fetchImpl) {
    const data = await requestJson(`/artists/${encodeURIComponent(artistId)}.json`, {}, fetchImpl);
    const urls = await requestJson("/artist_urls.json", {
      "search[artist_id]": artistId,
      limit: 100
    }, fetchImpl);
    return {
      ...artistCandidate(data),
      associatedUrls: (Array.isArray(urls) ? urls : [])
        .filter((entry) => entry.is_active !== false)
        .map((entry) => core.normalizeUrl(entry.url))
        .filter(Boolean)
    };
  }

  function normalizeDanbooruPost(raw) {
    const tags = (value) => core.cleanText(value).split(/\s+/).filter(Boolean);
    return core.normalizeUpdate({
      id: `danbooru:${raw.id}`,
      platform: "danbooru",
      externalId: raw.id,
      title: `Danbooru #${raw.id}`,
      pageUrl: `${DANBOORU_ORIGIN}/posts/${raw.id}`,
      sourceUrl: raw.source,
      previewUrl: raw.preview_file_url,
      largeImageUrl: raw.large_file_url,
      // 收件箱允许用户明确保存这条线索，因此这里必须保留原图地址。
      // 预览仍单独走 previewUrl，不会因为保存能力而让列表加载原图。
      imageUrl: raw.file_url || raw.large_file_url,
      width: raw.image_width,
      height: raw.image_height,
      indexedAt: raw.created_at,
      artistTags: tags(raw.tag_string_artist),
      generalTags: tags(raw.tag_string_general),
      characterTags: tags(raw.tag_string_character),
      workTags: tags(raw.tag_string_copyright),
      metaTags: tags(raw.tag_string_meta),
      score: raw.score,
      rating: raw.rating,
      fileExt: raw.file_ext,
      fileSize: raw.file_size,
      commentary: raw.artist_commentary,
      detailsLoaded: Boolean(raw.details_loaded)
    });
  }

  async function fetchArtistCommentary(postId, fetchImpl) {
    const id = core.cleanText(postId);
    if (!/^\d+$/.test(id)) throw new Error("作品缺少有效的 Danbooru ID。");
    try {
      const value = await requestJson(`/posts/${id}/artist_commentary.json`, {}, fetchImpl);
      return core.normalizeArtistCommentary(value);
    } catch (error) {
      // 没有作者简介是正常数据状态，不应把详情页或保存流程判作失败。
      if (Number(error && error.status) === 404) return core.normalizeArtistCommentary();
      throw error;
    }
  }

  async function fetchPostDetails(postId, fetchImpl) {
    const id = core.cleanText(postId);
    if (!/^\d+$/.test(id)) throw new Error("作品缺少有效的 Danbooru ID。");
    const post = await requestJson(`/posts/${id}.json`, {}, fetchImpl);
    const commentary = await fetchArtistCommentary(id, fetchImpl);
    return normalizeDanbooruPost({
      ...post,
      artist_commentary: commentary,
      details_loaded: true
    });
  }

  async function fetchUpdates(identity, options, fetchImpl) {
    const config = options || {};
    const tag = core.cleanText(identity && identity.canonicalName);
    if (!tag) throw new Error("Danbooru 身份缺少规范画师标签。");
    const params = {
      tags: tag,
      limit: Math.min(Math.max(Number(config.limit) || 24, 1), 50),
      only: [
        "id", "created_at", "score", "rating", "source", "file_ext", "file_size",
        "preview_file_url", "large_file_url", "file_url", "image_width", "image_height",
        "tag_string_general", "tag_string_artist", "tag_string_character",
        "tag_string_copyright", "tag_string_meta"
      ].join(",")
    };
    if (config.beforeId) params.page = `b${config.beforeId}`;
    const data = await requestJson("/posts.json", params, fetchImpl);
    return (Array.isArray(data) ? data : []).map(normalizeDanbooruPost);
  }

  // 主动采集用：返回原始 post，字段比 fetchUpdates 全（要下载地址、体积、评分）。
  // page=b<id> 是 Danbooru 的游标分页，实测可用。
  const HARVEST_FIELDS = [
    "id", "created_at", "score", "rating", "source", "md5", "file_ext", "file_size",
    "image_width", "image_height", "file_url", "large_file_url", "preview_file_url",
    "tag_string_general", "tag_string_artist", "tag_string_character",
    "tag_string_copyright", "tag_string_meta"
  ].join(",");

  async function fetchArtistPosts(tagQuery, options, fetchImpl) {
    const config = options || {};
    const tags = core.cleanText(tagQuery);
    if (!tags) throw new Error("缺少用于采集的 Danbooru 检索条件。");
    const params = {
      tags,
      limit: Math.min(Math.max(Number(config.limit) || 40, 1), 200),
      only: HARVEST_FIELDS
    };
    if (config.beforeId) params.page = `b${config.beforeId}`;
    const data = await requestJson("/posts.json", params, fetchImpl);
    return Array.isArray(data) ? data : [];
  }

  function createDanbooruIdentity(candidate) {
    return core.normalizeIdentity({
      platform: "danbooru",
      label: "Danbooru",
      profileUrl: candidate.profileUrl,
      externalId: candidate.externalId,
      canonicalName: candidate.canonicalName,
      aliases: candidate.aliases,
      associatedUrls: candidate.associatedUrls,
      status: "confirmed",
      provenance: "danbooru-api"
    });
  }

  // ---- 网络自检 ----
  //
  // Danbooru 的失败有好几层，症状却长得一样（都是"图出不来"或"搜不到"）：
  //   连不上主站  → DNS / 代理 / 墙
  //   主站通但查询 500 → 服务端慢查询，换个检索式即可
  //   API 都正常但 CDN 拿不到图 → 图片走的是另一个域名，通常是插件窗口拦了远程图片
  // 分层探测才能指出到底卡在哪一层，而不是笼统地说"网络有问题"。
  function classifyProbe(result) {
    if (result.ok) {
      const level = result.ms > 6000 ? "slow" : "ok";
      return { ...result, level };
    }
    const status = Number(result.status) || 0;
    if (result.queryTimeout) return { ...result, level: "warn" };
    if (status === 429) return { ...result, level: "warn" };
    return { ...result, level: "fail" };
  }

  async function timed(run) {
    const started = Date.now();
    try {
      const value = await run();
      return { ok: true, ms: Date.now() - started, value };
    } catch (error) {
      return {
        ok: false,
        ms: Date.now() - started,
        status: error.status,
        queryTimeout: Boolean(error.queryTimeout),
        message: error.message || String(error)
      };
    }
  }

  // deps 全部可注入，测试时无需真的联网。
  async function diagnose(deps) {
    const options = deps || {};
    const json = options.requestJson || ((path, params) => requestJsonOnce(path, params));
    const probeImage = options.probeImage || nodeProbeUrl;
    const steps = [];

    // 1. 主站是否可达：拉一条 post，是最便宜的真实请求
    const reach = classifyProbe(await timed(() => json("/posts.json", { limit: 1 })));
    steps.push({ key: "reach", label: "Danbooru 主站连通", ...reach });

    // 2. 查询能力：走和搜索同一个索引接口
    if (reach.ok) {
      const query = classifyProbe(await timed(() =>
        json("/autocomplete.json", { "search[query]": "tesin", "search[type]": "tag_query", limit: 1 })));
      steps.push({ key: "query", label: "画师检索接口", ...query });
    } else {
      steps.push({ key: "query", label: "画师检索接口", level: "skip", message: "主站不通，已跳过。" });
    }

    // 3. 图片 CDN：与 API 是不同域名，单独测。缩略图打不开多半卡在这一层。
    const sample = reach.ok && Array.isArray(reach.value) && reach.value[0];
    const imageUrl = sample && (sample.preview_file_url || sample.large_file_url || sample.file_url);
    if (imageUrl) {
      const image = classifyProbe(await timed(() => probeImage(imageUrl)));
      steps.push({ key: "image", label: "图片 CDN（缩略图）", ...image, url: imageUrl });
    } else {
      steps.push({ key: "image", label: "图片 CDN（缩略图）", level: "skip", message: "拿不到样本地址，已跳过。" });
    }

    const worst = steps.some((step) => step.level === "fail") ? "fail"
      : steps.some((step) => step.level === "warn" || step.level === "slow") ? "warn"
        : "ok";
    return { steps, level: worst, summary: summarizeDiagnosis(steps, worst) };
  }

  function summarizeDiagnosis(steps, level) {
    const byKey = Object.fromEntries(steps.map((step) => [step.key, step]));
    if (byKey.reach && byKey.reach.level === "fail") {
      return "连不上 Danbooru 主站。检查网络代理设置，或稍后再试。";
    }
    if (byKey.image && byKey.image.level === "fail") {
      return "主站正常，但图片 CDN 拿不到图。缩略图会自动回落到本地抓取，速度较慢但不影响下载。";
    }
    if (byKey.query && byKey.query.level === "warn") {
      return "检索接口响应异常（多为服务端限流或慢查询），过一会儿再试。";
    }
    if (level === "warn") return "能连通，但响应偏慢，采集时可能需要多等一会儿。";
    return "各项正常。";
  }

  // 只要状态码，不下载图片本体：Range 取头 1 字节，服务端忽略就立刻掐断。
  function nodeProbeUrl(url) {
    return new Promise((resolve, reject) => {
      const https = require("https");
      const request = https.get(url, {
        headers: { "User-Agent": USER_AGENT, Range: "bytes=0-0" }
      }, (response) => {
        const status = Number(response.statusCode) || 0;
        response.destroy();
        if (status >= 200 && status < 400) resolve({ status });
        else {
          const error = new Error(`图片服务返回 ${status}。`);
          error.status = status;
          reject(error);
        }
      });
      request.setTimeout(15000, () => request.destroy(new Error("图片请求超时。")));
      request.on("error", reject);
    });
  }

  return {
    DANBOORU_ORIGIN,
    USER_AGENT,
    buildUrl,
    avatarUrlFromHtml,
    resolveProfileAvatar,
    publicAvatar,
    acceptsAvatar,
    diagnose,
    classifyProbe,
    summarizeDiagnosis,
    requestJson,
    describeFailure,
    artistCandidate,
    suggestArtistNames,
    artistsByExactName,
    searchArtists,
    getArtist,
    normalizeDanbooruPost,
    fetchArtistCommentary,
    fetchPostDetails,
    fetchUpdates,
    fetchArtistPosts,
    createDanbooruIdentity
  };
});
