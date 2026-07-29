const assert = require("assert");
const connectors = require("../js/connectors.js");

function response(data, status = 200, bodyText = "") {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return data; },
    async text() { return bodyText || JSON.stringify(data); }
  };
}

async function test(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

test("公开主页头像同时支持 og:image、属性乱序与相对地址", async () => {
  const first = connectors.avatarUrlFromHtml(
    '<meta content="/avatars/a.jpg" property="og:image">',
    "https://example.com/artist"
  );
  assert.strictEqual(first, "https://example.com/avatars/a.jpg");
  const second = connectors.avatarUrlFromHtml(
    '<meta name="twitter:image" content="https://cdn.example.com/b.jpg">',
    "https://example.com/artist"
  );
  assert.strictEqual(second, "https://cdn.example.com/b.jpg");
});

test("来源头像解析可注入页面读取器，登录受限平台不污染其它连接器", async () => {
  const result = await connectors.resolveProfileAvatar({
    platform: "website",
    profileUrl: "https://example.com/artist"
  }, {
    loadText: async () => '<meta property="og:image" content="https://cdn.example.com/avatar.png">'
  });
  assert.strictEqual(result.url, "https://cdn.example.com/avatar.png");
  assert.strictEqual(result.platform, "website");
});

(async () => {
  // 旧实现用 search[any_name_matches]=*query*，带通配符会让 Danbooru 全表扫描，
  // 实测三次里两次返回 500 ActiveRecord::QueryCanceled。
  // 现在改走官方索引接口 autocomplete，再按精确名取详情。
  await test("Danbooru 搜索走 autocomplete 索引接口，不再用通配符全表扫描", async () => {
    const urls = [];
    const result = await connectors.searchArtists("tesin", async (url) => {
      urls.push(url);
      if (url.includes("/autocomplete.json")) {
        return response([{ type: "tag", label: "tesin (7aehyun)", value: "tesin_(7aehyun)", category: 1 }]);
      }
      return response([{
        id: 181844,
        name: "tesin_(7aehyun)",
        other_names: ["Tesin", "7aehyun"],
        is_deleted: false
      }]);
    });
    assert.ok(urls[0].includes("/autocomplete.json"), "第一步必须是 autocomplete");
    assert.ok(urls[0].includes("search%5Btype%5D=artist"));
    assert.ok(urls.every((url) => !url.includes("any_name_matches")), "不得再使用 any_name_matches");
    assert.ok(urls[1].includes("search%5Bname%5D=tesin_%287aehyun%29"), "第二步按精确名取详情");
    assert.strictEqual(result[0].externalId, "181844");
    assert.strictEqual(result[0].canonicalName, "tesin_(7aehyun)");
  });

  await test("数据库查询超时不重试，并给出可理解的说明", async () => {
    let calls = 0;
    await assert.rejects(
      () => connectors.searchArtists("t", async () => {
        calls += 1;
        return response({}, 500, '{"error":"ActiveRecord::QueryCanceled","message":"The database timed out running your query."}');
      }),
      /查询超时/
    );
    assert.strictEqual(calls, 1, "慢查询重试只会再超时一次，必须只请求一次");
  });

  await test("单条候选取详情失败不影响其余候选", async () => {
    const result = await connectors.searchArtists("a", async (url) => {
      if (url.includes("/autocomplete.json")) {
        return response([{ value: "bad_one" }, { value: "good_one" }]);
      }
      if (url.includes("bad_one")) return response({}, 503);
      return response([{ id: 7, name: "good_one", other_names: [] }]);
    });
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].canonicalName, "good_one");
  });

  await test("绑定画师时同时取得有效关联网址", async () => {
    let call = 0;
    const artist = await connectors.getArtist("181844", async () => {
      call += 1;
      if (call === 1) return response({
        id: 181844,
        name: "tesin_(7aehyun)",
        other_names: ["Tesin"]
      });
      return response([
        { url: "https://x.com/06Tesin", is_active: true },
        { url: "https://x.com/old", is_active: false }
      ]);
    });
    assert.deepStrictEqual(artist.associatedUrls, ["https://x.com/06Tesin"]);
  });

  await test("作品响应会转换为来源明确的更新条目", async () => {
    const updates = await connectors.fetchUpdates(
      { canonicalName: "tesin_(7aehyun)" },
      { limit: 12 },
      async () => response([{
        id: 11740486,
        created_at: "2026-07-06T14:21:49.359-04:00",
        source: "https://x.com/artist/status/1",
        preview_file_url: "https://cdn.donmai.us/preview.jpg",
        large_file_url: "https://cdn.donmai.us/sample.jpg",
        file_url: "https://cdn.donmai.us/original.jpg",
        tag_string_character: "character_a",
        tag_string_copyright: "work_a"
      }])
    );
    assert.strictEqual(updates[0].id, "danbooru:11740486");
    assert.strictEqual(updates[0].sourceUrl, "https://x.com/artist/status/1");
    assert.strictEqual(updates[0].imageUrl, "https://cdn.donmai.us/original.jpg");
    assert.deepStrictEqual(updates[0].characterTags, ["character_a"]);
  });

  await test("429 会返回可理解的限流错误", async () => {
    await assert.rejects(
      () => connectors.searchArtists("tesin", async () => response({}, 429)),
      /请求过于频繁/
    );
  });

  // ---- 网络自检 ----
  // 三层失败在界面上的症状长得一样（图出不来 / 搜不到），
  // 自检的全部价值就在于分层定位，所以每层的结论都要锁死。

  await test("主站不通时跳过后续检测，并直接指向网络或代理", async () => {
    const report = await connectors.diagnose({
      requestJson: async () => { throw new Error("getaddrinfo EAI_AGAIN"); },
      probeImage: async () => { throw new Error("不该走到这里"); }
    });
    assert.strictEqual(report.level, "fail");
    assert.strictEqual(report.steps[0].level, "fail");
    assert.strictEqual(report.steps[1].level, "skip", "主站不通就不必再试检索接口");
    assert.strictEqual(report.steps[2].level, "skip");
    assert.match(report.summary, /连不上 Danbooru 主站/);
  });

  await test("主站正常但图片 CDN 挂掉时，指向 CDN 而非笼统报网络故障", async () => {
    const report = await connectors.diagnose({
      requestJson: async (path) =>
        path === "/posts.json" ? [{ preview_file_url: "https://cdn.donmai.us/p/a.jpg" }] : [],
      probeImage: async () => { throw new Error("图片服务返回 403。"); }
    });
    assert.strictEqual(report.steps[0].level, "ok");
    assert.strictEqual(report.steps[1].level, "ok");
    assert.strictEqual(report.steps[2].level, "fail");
    assert.match(report.summary, /图片 CDN/);
  });

  test("限流与慢查询算异常而非彻底失败", () => {
    assert.strictEqual(connectors.classifyProbe({ ok: false, status: 429, ms: 200 }).level, "warn");
    assert.strictEqual(connectors.classifyProbe({ ok: false, queryTimeout: true, ms: 9000 }).level, "warn");
    assert.strictEqual(connectors.classifyProbe({ ok: false, status: 0, ms: 100 }).level, "fail");
  });

  test("响应过慢单独标出，不混作正常", () => {
    assert.strictEqual(connectors.classifyProbe({ ok: true, ms: 800 }).level, "ok");
    assert.strictEqual(connectors.classifyProbe({ ok: true, ms: 9000 }).level, "slow");
  });

  await test("全部正常时不误报", async () => {
    const report = await connectors.diagnose({
      requestJson: async (path) =>
        path === "/posts.json" ? [{ preview_file_url: "https://cdn.donmai.us/p/a.jpg" }] : [],
      probeImage: async () => ({ status: 206 })
    });
    assert.strictEqual(report.level, "ok");
    assert.match(report.summary, /正常/);
  });

  console.log("connector tests passed");
})();
