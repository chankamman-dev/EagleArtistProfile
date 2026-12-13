const assert = require("assert");
const harvest = require("../js/harvest.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

// 以下素材名取自用户真实资源库（Grabber 采集），
// 三个 id 已与 Danbooru 核对：artist / copyright / 尺寸 / 格式全部一致。
const REAL_ITEMS = [
  { name: "10148208,naruto_maki_(naruto05),girls_band_cry,ebizuka_tomo+rupa_(girls_band_cry)", url: "" },
  { name: "10091697,naruto_maki_(naruto05),girls_band_cry,ebizuka_tomo+rupa_(girls_band_cry)", url: "" },
  { name: "10091595,naruto_maki_(naruto05),original,unknown", url: "" }
];

test("能从 Grabber 命名的素材里解析出 Danbooru post id", () => {
  assert.strictEqual(harvest.postIdFromItemName(REAL_ITEMS[0].name), "10148208");
  assert.strictEqual(harvest.postIdFromItemName(REAL_ITEMS[2].name), "10091595");
  // 手工命名的素材不应被误判成 post id
  assert.strictEqual(harvest.postIdFromItemName("我的插画.jpg"), "");
  assert.strictEqual(harvest.postIdFromItemName("2024,旅行照片"), "2024");
  assert.strictEqual(harvest.postIdFromItemName(""), "");
});

// 关键：Grabber 素材的 url 与 tags 字段都是空的，标签写在 annotation。
// 若判重依赖 url，一条都命中不了，74 张会被整批重下。
test("判重同时覆盖 Grabber 文件名与本插件写入的 website", () => {
  const known = harvest.knownPostIds([
    ...REAL_ITEMS,
    { name: "随手存的图", url: "https://danbooru.donmai.us/posts/9999999" }
  ]);
  assert.strictEqual(known.has("10148208"), true);
  assert.strictEqual(known.has("10091595"), true);
  assert.strictEqual(known.has("9999999"), true);
  assert.strictEqual(known.size, 4);
});

test("新增候选会剔除库里已有的作品", () => {
  const posts = [
    { id: 10148208, file_url: "https://cdn.donmai.us/a.jpg", tag_string_artist: "x" },
    { id: 11835589, file_url: "https://cdn.donmai.us/b.jpg", tag_string_artist: "x" },
    { id: 11835589, file_url: "https://cdn.donmai.us/b.jpg", tag_string_artist: "x" }
  ];
  const fresh = harvest.selectNewCandidates(posts, harvest.knownPostIds(REAL_ITEMS));
  assert.strictEqual(fresh.length, 1, "已有的要跳过，同页重复的也只留一条");
  assert.strictEqual(fresh[0].id, "11835589");
});

test("没有可下载地址的作品会被跳过", () => {
  const fresh = harvest.selectNewCandidates([{ id: 1, file_url: "" }], new Set());
  assert.strictEqual(fresh.length, 0);
});

test("文件名沿用 Grabber 约定，便于与既有素材统一判重", () => {
  const name = harvest.buildFileName({
    id: 11744537,
    tag_string_artist: "naruto_maki_(naruto05)",
    tag_string_copyright: "science_adventure steins;gate",
    tag_string_character: "okabe_rintarou shiina_mayuri"
  });
  assert.strictEqual(name,
    "11744537,naruto_maki_(naruto05),science_adventure+steins;gate,okabe_rintarou+shiina_mayuri");
  // 空字段回落为 unknown，与既有素材一致
  assert.strictEqual(harvest.buildFileName({ id: 1, tag_string_artist: "a" }), "1,a,unknown,unknown");
  // 解析回来必须还原成同一个 id
  assert.strictEqual(harvest.postIdFromItemName(name), "11744537");
});

test("文件名会剔除 Windows 禁用字符", () => {
  const name = harvest.buildFileName({ id: 5000000, tag_string_artist: 'a/b:c*d?e"f<g>h|i' });
  assert.ok(!/[\\/:*?"<>|]/.test(name.split(",")[1]));
  assert.strictEqual(harvest.postIdFromItemName(name), "5000000");
});

// id 至少 4 位是有意的取舍：真实 post id 都是 7–8 位，
// 而放宽到 1 位会把"3,草稿"这类手工命名误判成 post id。
test("过短的数字前缀不会被当成 post id", () => {
  assert.strictEqual(harvest.postIdFromItemName("3,草稿"), "");
  assert.strictEqual(harvest.postIdFromItemName("12,合集"), "");
});

test("检索式按需拼接 metatag 与排除标签", () => {
  assert.strictEqual(harvest.buildTagQuery("tesin_(7aehyun)", {}), "tesin_(7aehyun)");
  assert.strictEqual(
    harvest.buildTagQuery("tesin_(7aehyun)", { minScore: 50, excludeTags: ["monochrome", "-comic"] }),
    "tesin_(7aehyun) score:>=50 -monochrome -comic"
  );
  assert.strictEqual(
    harvest.buildTagQuery("a", { ratings: ["general"] }),
    "a rating:general"
  );
  // 多个分级无法用单个 metatag 表达，交给本地过滤，不写进检索式
  assert.strictEqual(harvest.buildTagQuery("a", { ratings: ["general", "sensitive"] }), "a");
});

test("写入 Eagle 的载荷带上条目页地址，供以后判重", () => {
  const candidate = harvest.selectNewCandidates([{
    id: 11835589,
    file_url: "https://cdn.donmai.us/original/c6/24/abc.jpg",
    tag_string_artist: "naruto_maki_(naruto05)",
    tag_string_general: "1girl,solo"
  }], new Set())[0];
  const payload = harvest.buildEaglePayload(candidate, "FOLDER1");
  assert.strictEqual(payload.website, "https://danbooru.donmai.us/posts/11835589");
  assert.strictEqual(payload.url, "https://cdn.donmai.us/original/c6/24/abc.jpg");
  assert.deepStrictEqual(payload.folders, ["FOLDER1"]);
  assert.ok(payload.annotation.includes("naruto_maki_(naruto05)"));
});

test("Eagle 注释会保留作者原始简介、翻译与原始来源", () => {
  const candidate = harvest.selectNewCandidates([{
    id: 11902132,
    file_url: "https://cdn.donmai.us/original.jpg",
    source: "https://x.com/ponkan_8/status/1",
    tag_string_artist: "ponkan_8",
    tag_string_general: "1girl aquarium",
    artist_commentary: {
      original_description: "結衣ちゃんと水族館デート🪼",
      translated_description: "与结衣的水族馆约会"
    },
    details_loaded: true
  }], new Set())[0];
  const payload = harvest.buildEaglePayload(candidate, "FOLDER1");
  assert.match(payload.annotation, /【作者原始简介】\n結衣ちゃんと水族館デート🪼/);
  assert.match(payload.annotation, /【翻译简介】\n与结衣的水族馆约会/);
  assert.match(payload.annotation, /【原始来源】\nhttps:\/\/x\.com\/ponkan_8\/status\/1/);
});

test("更新收件箱复用采集载荷，不形成第二套文件名与判重规则", () => {
  const candidate = harvest.candidateFromUpdate({
    externalId: "11835589",
    imageUrl: "https://cdn.donmai.us/original/c6/24/abc.jpg",
    previewUrl: "https://cdn.donmai.us/preview/c6/24/abc.jpg",
    sourceUrl: "https://x.com/artist/status/1",
    indexedAt: "2026-07-25T00:00:00Z",
    characterTags: ["character_a"],
    workTags: ["work_a"],
    generalTags: ["1girl", "aquarium"],
    metaTags: ["highres"],
    commentary: { originalDescription: "作者原文" },
    detailsLoaded: true
  }, "artist_a");
  assert.strictEqual(candidate.id, "11835589");
  assert.strictEqual(candidate.downloadUrl, "https://cdn.donmai.us/original/c6/24/abc.jpg");
  assert.strictEqual(candidate.fileName, "11835589,artist_a,work_a,character_a");
  assert.ok(candidate.annotation.includes("artist_a"));
  assert.ok(candidate.annotation.includes("1girl,aquarium"));
  assert.ok(candidate.annotation.includes("【作者原始简介】\n作者原文"));
});

// 三个地址各司其职：缩略图省流量、大图够看清、下载必须是原图。
// 若 sampleUrl 退化成 file_url，点开预览就会拉几 MB 的原图。
test("缩略图 / 大图 / 下载各用不同分辨率的地址", () => {
  const candidate = harvest.selectNewCandidates([{
    id: 11835589,
    preview_file_url: "https://cdn.donmai.us/preview/a.jpg",
    large_file_url: "https://cdn.donmai.us/sample/a.jpg",
    file_url: "https://cdn.donmai.us/original/a.png"
  }], new Set())[0];
  assert.strictEqual(candidate.previewUrl, "https://cdn.donmai.us/preview/a.jpg");
  assert.strictEqual(candidate.sampleUrl, "https://cdn.donmai.us/sample/a.jpg");
  assert.strictEqual(candidate.downloadUrl, "https://cdn.donmai.us/original/a.png");
  // 没有 sample 时回落到原图，不能是空的
  const noSample = harvest.selectNewCandidates([{
    id: 2, file_url: "https://cdn.donmai.us/original/b.png"
  }], new Set())[0];
  assert.strictEqual(noSample.sampleUrl, "https://cdn.donmai.us/original/b.png");
});

test("采集候选保留详情面板需要的全部分类标签", () => {
  const candidate = harvest.normalizeCandidate({
    id: 11835589,
    file_url: "https://cdn.donmai.us/original/a.jpg",
    tag_string_artist: "artist_a artist_b",
    tag_string_copyright: "work_a",
    tag_string_character: "character_a",
    tag_string_general: "1girl long_hair",
    tag_string_meta: "highres official_art"
  });
  assert.deepStrictEqual(candidate.artistTags, ["artist_a", "artist_b"]);
  assert.deepStrictEqual(candidate.workTags, ["work_a"]);
  assert.deepStrictEqual(candidate.characterTags, ["character_a"]);
  assert.deepStrictEqual(candidate.generalTags, ["1girl", "long_hair"]);
  assert.deepStrictEqual(candidate.metaTags, ["highres", "official_art"]);
});

test("体积汇总用于下载前的预估", () => {
  const summary = harvest.summarize([{ fileSize: 3.3 * 1024 * 1024 }, { fileSize: 269 * 1024 }]);
  assert.strictEqual(summary.count, 2);
  assert.ok(harvest.formatBytes(summary.totalBytes).endsWith("MB"));
});

// ---- 下载队列 ----

async function asyncTest(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

function candidates(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: String(11000000 + index),
    downloadUrl: `https://cdn.donmai.us/${index}.jpg`,
    fileName: `${11000000 + index},artist,unknown,unknown`
  }));
}

(async () => {
  await asyncTest("追加批次与失败重试都保留入队时的目标文件夹", async () => {
    const targets = [];
    const queue = harvest.createDownloadQueue({
      download: async (item, folderId) => {
        targets.push(folderId);
        if (targets.length === 1) throw new Error("offline");
      }
    });
    const [first, second] = candidates(2);
    queue.add([first], "A");
    const running = queue.start();
    queue.add([second], "B");
    await running;
    assert.strictEqual(queue.retryFailed(), 1);
    await queue.start();
    assert.deepStrictEqual(targets, ["A", "B", "A"]);
  });

  await asyncTest("队列串行下载并汇报每条状态", async () => {
    const order = [];
    const queue = harvest.createDownloadQueue({
      concurrency: 1,
      delayMs: 0,
      download: async (candidate) => { order.push(candidate.id); }
    });
    queue.add(candidates(3));
    const result = await queue.start();
    assert.deepStrictEqual(order, ["11000000", "11000001", "11000002"]);
    assert.strictEqual(result.counts.done, 3);
    assert.strictEqual(result.finished, true);
  });

  await asyncTest("单条失败不中断整批，并保留失败原因", async () => {
    const queue = harvest.createDownloadQueue({
      concurrency: 1,
      delayMs: 0,
      download: async (candidate) => {
        if (candidate.id === "11000001") throw new Error("HTTP 403");
      }
    });
    queue.add(candidates(3));
    const result = await queue.start();
    assert.strictEqual(result.counts.done, 2);
    assert.strictEqual(result.counts.failed, 1);
    const failed = result.entries.find((entry) => entry.status === "failed");
    assert.strictEqual(failed.candidate.id, "11000001");
    assert.strictEqual(failed.error, "HTTP 403");
  });

  await asyncTest("失败的条目可以重试", async () => {
    let attempt = 0;
    const queue = harvest.createDownloadQueue({
      concurrency: 1,
      delayMs: 0,
      download: async () => {
        attempt += 1;
        if (attempt === 1) throw new Error("临时失败");
      }
    });
    queue.add(candidates(1));
    await queue.start();
    assert.strictEqual(queue.snapshot().counts.failed, 1);
    assert.strictEqual(queue.retryFailed(), 1);
    const result = await queue.start();
    assert.strictEqual(result.counts.done, 1);
    assert.strictEqual(result.counts.failed, 0);
  });

  await asyncTest("并发可调，且不会超过设定路数", async () => {
    let active = 0;
    let peak = 0;
    const queue = harvest.createDownloadQueue({
      concurrency: 3,
      delayMs: 0,
      download: async () => {
        active += 1;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active -= 1;
      }
    });
    queue.add(candidates(9));
    await queue.start();
    assert.strictEqual(peak, 3, `并发应恰好为 3，实际峰值 ${peak}`);
  });

  await asyncTest("取消后剩余条目标记为已取消，不再下载", async () => {
    let downloaded = 0;
    const queue = harvest.createDownloadQueue({
      concurrency: 1,
      delayMs: 0,
      download: async () => {
        downloaded += 1;
        if (downloaded === 2) queue.cancel();
      }
    });
    queue.add(candidates(6));
    const result = await queue.start();
    assert.strictEqual(downloaded, 2);
    assert.strictEqual(result.counts.canceled, 4);
  });

  await asyncTest("重复加入同一作品不会产生两条队列项", async () => {
    const queue = harvest.createDownloadQueue({ download: async () => {} });
    queue.add(candidates(3));
    queue.add(candidates(3));
    assert.strictEqual(queue.snapshot().total, 3);
  });

  await asyncTest("限速会在每条之间等待", async () => {
    const waits = [];
    const queue = harvest.createDownloadQueue({
      concurrency: 1,
      delayMs: 500,
      download: async () => {},
      wait: async (ms) => { waits.push(ms); }
    });
    queue.add(candidates(3));
    await queue.start();
    assert.deepStrictEqual(waits, [500, 500, 500]);
  });

  console.log("harvest tests passed");
})();
