const assert = require("assert");
const storeApi = require("../js/store.js");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test("本地存储回退可读写 V2 Library", () => {
  const storage = memoryStorage();
  const store = storeApi.emptyStore();
  storeApi.setProfile(store, { path: "D:/My.library", name: "我的图库" }, {
    folderIds: ["folder-1"],
    displayName: "画师 A",
    aliases: ["artist_a"]
  });
  assert.strictEqual(storeApi.save(null, storage, store), true);
  const loaded = storeApi.load(null, storage);
  const profile = storeApi.getProfile(loaded, "d:/my.library", "folder-1");
  assert.strictEqual(profile.displayName, "画师 A");
  assert.deepStrictEqual(profile.aliases, ["artist_a"]);
});

test("V1 profiles 映射会迁移为 V2 artists 映射", () => {
  const migrated = storeApi.normalizeStore({
    version: 1,
    libraries: {
      "d:/my.library": {
        path: "D:/My.library",
        name: "我的图库",
        profiles: {
          "folder-1": {
            folderId: "folder-1",
            displayName: "旧档案",
            links: [{ label: "X", url: "https://x.com/legacy" }]
          }
        }
      }
    }
  });
  const profile = storeApi.getProfile(migrated, "D:/My.library", "folder-1");
  assert.strictEqual(migrated.version, 2);
  assert.strictEqual(profile.displayName, "旧档案");
  assert.strictEqual(profile.identities[0].platform, "x");
});

test("旧单卡渐变会迁移为 Library 全局主题", () => {
  const migrated = storeApi.normalizeStore({
    version: 2,
    libraries: {
      "d:/my.library": {
        path: "D:/My.library",
        artists: {
          a: {
            id: "a",
            displayName: "A",
            cardAppearance: {
              gradientStrength: 80,
              gradientReach: 70,
              gradientDirection: "right",
              gradientColor: "#223344"
            }
          }
        }
      }
    }
  });
  const theme = storeApi.getCardTheme(migrated, "D:/My.library");
  assert.strictEqual(theme.gradientAngle, 270);
  assert.strictEqual(theme.gradientStops[0].color, "#223344");
  assert.strictEqual(theme.gradientStops[0].opacity, 80);
  assert.strictEqual("gradientStrength" in storeApi.getProfile(migrated, "D:/My.library", "a").cardAppearance, false);
});

test("错误版本遗留的默认完整显示会一次性恢复为铺满", () => {
  const migrated = storeApi.normalizeStore({
    version: 2,
    libraries: {
      "d:/my.library": {
        path: "D:/My.library",
        artists: {
          a: { id: "a", displayName: "A", cardAppearance: { fitMode: "contain" } }
        }
      }
    }
  });
  assert.strictEqual(storeApi.getProfile(migrated, "D:/My.library", "a").cardAppearance.fitMode, "cover");
  const reloaded = storeApi.normalizeStore(migrated);
  reloaded.libraries["d:/my.library"].artists.a.cardAppearance.fitMode = "contain";
  assert.strictEqual(storeApi.normalizeStore(reloaded).libraries["d:/my.library"].artists.a.cardAppearance.fitMode, "contain");
});

test("Library 主题修改不会写进单个画师档案", () => {
  const store = storeApi.emptyStore();
  const library = { path: "D:/A.library", name: "A" };
  const profile = storeApi.setProfile(store, library, { folderIds: ["1"], displayName: "A" });
  storeApi.setCardTheme(store, library, { imageOpacity: 42, gradientAngle: 180 });
  assert.strictEqual(storeApi.getCardTheme(store, library.path).imageOpacity, 42);
  assert.strictEqual("imageOpacity" in storeApi.getProfile(store, library.path, profile.id).cardAppearance, false);
});

test("后台更新设置按资源库保存并经过规范化", () => {
  const store = storeApi.emptyStore();
  const library = { path: "D:/A.library", name: "A" };
  storeApi.setBackgroundUpdates(store, library, {
    enabled: true,
    intervalHours: 12,
    lastRunAt: 100,
    nextRunAt: 200,
    lastResult: { checked: 3, newCount: 2 }
  });
  const settings = storeApi.getBackgroundUpdates(store, library.path);
  assert.strictEqual(settings.enabled, true);
  assert.strictEqual(settings.intervalHours, 12);
  assert.strictEqual(settings.lastResult.newCount, 2);
});

test("旧资源库自动获得关闭的后台更新默认值", () => {
  const migrated = storeApi.normalizeStore({
    libraries: { a: { path: "D:/A.library", artists: {} } }
  });
  const settings = storeApi.getBackgroundUpdates(migrated, "D:/A.library");
  assert.strictEqual(settings.enabled, false);
  assert.strictEqual(settings.intervalHours, 24);
});

test("不同资源库的画师档案互不混合", () => {
  const store = storeApi.emptyStore();
  storeApi.setProfile(store, { path: "D:/A.library", name: "A" }, {
    folderIds: ["same-folder"], displayName: "A 画师"
  });
  storeApi.setProfile(store, { path: "D:/B.library", name: "B" }, {
    folderIds: ["same-folder"], displayName: "B 画师"
  });
  assert.strictEqual(storeApi.getProfile(store, "D:/A.library", "same-folder").displayName, "A 画师");
  assert.strictEqual(storeApi.getProfile(store, "D:/B.library", "same-folder").displayName, "B 画师");
});

test("档案 ID 与文件夹 ID 都能定位同一位画师", () => {
  const store = storeApi.emptyStore();
  const library = { path: "D:/A.library", name: "A" };
  const saved = storeApi.setProfile(store, library, {
    folderIds: ["folder-a", "folder-b"], displayName: "画师"
  });
  assert.strictEqual(storeApi.getProfile(store, library.path, saved.id).id, saved.id);
  assert.strictEqual(storeApi.getProfile(store, library.path, "folder-b").id, saved.id);
});

test("删除档案不会影响其他档案", () => {
  const store = storeApi.emptyStore();
  const library = { path: "D:/A.library", name: "A" };
  const one = storeApi.setProfile(store, library, { folderIds: ["1"], displayName: "一" });
  const two = storeApi.setProfile(store, library, { folderIds: ["2"], displayName: "二" });
  assert.strictEqual(storeApi.removeProfile(store, library.path, one.id), true);
  assert.strictEqual(storeApi.getProfile(store, library.path, "1"), null);
  assert.strictEqual(storeApi.getProfile(store, library.path, two.id).displayName, "二");
});

// ---- 存储加固回归 ----

const fs = require("fs");
const os = require("os");
const path = require("path");

const tempDirs = [];

function tempLibrary() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eagle-artist-"));
  tempDirs.push(dir);
  return { path: dir, name: "临时库" };
}

function libraryFile(library) {
  return path.join(library.path, ".eagle-artist-library", "library.json");
}

function seed(library, displayName) {
  const store = storeApi.emptyStore();
  storeApi.setProfile(store, library, { folderIds: ["f1"], displayName });
  return store;
}

test("写入是原子的：完成后不留临时文件，第二次写入会留下备份", () => {
  const library = tempLibrary();
  const file = libraryFile(library);

  const first = storeApi.saveWithStatus(null, null, seed(library, "第一版"), library);
  assert.strictEqual(first.ok, true);
  assert.strictEqual(first.fileSaved, true);
  assert.strictEqual(fs.existsSync(file), true);
  assert.strictEqual(fs.existsSync(`${file}.tmp`), false, "临时文件必须已被 rename 掉");
  assert.strictEqual(first.backedUp, false, "首次写入没有可备份的旧文件");

  const second = storeApi.saveWithStatus(null, null, seed(library, "第二版"), library);
  assert.strictEqual(second.backedUp, true);
  assert.strictEqual(fs.existsSync(`${file}.bak`), true);
  assert.strictEqual(fs.existsSync(`${file}.tmp`), false);

  const backup = JSON.parse(fs.readFileSync(`${file}.bak`, "utf8"));
  const backupName = Object.values(Object.values(backup.libraries)[0].artists)[0].displayName;
  assert.strictEqual(backupName, "第一版", "备份应保留上一版内容");
});

test("损坏的档案文件会被改名保留，不会被直接覆盖", () => {
  const library = tempLibrary();
  const file = libraryFile(library);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "{ 这不是合法 JSON", "utf8");

  const result = storeApi.saveWithStatus(null, null, seed(library, "新数据"), library);
  assert.strictEqual(result.ok, true);
  assert.ok(result.preservedCorruptPath, "损坏文件必须被改名保留");
  assert.strictEqual(fs.readFileSync(result.preservedCorruptPath, "utf8"), "{ 这不是合法 JSON");
  assert.doesNotThrow(() => JSON.parse(fs.readFileSync(file, "utf8")));
});

test("档案文件损坏时不会静默退回旧副本", () => {
  const library = tempLibrary();
  const file = libraryFile(library);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "坏掉的内容", "utf8");

  // 只写回退副本，不碰资源库文件，保持它处于损坏状态
  const storage = memoryStorage();
  storeApi.save(null, storage, seed(library, "localStorage 里的旧数据"), null);
  assert.ok(storage.getItem(storeApi.FALLBACK_KEY), "前置条件：回退副本里确实有旧数据");

  const status = storeApi.loadWithStatus(null, storage, library);
  assert.strictEqual(status.corrupt, true);
  assert.strictEqual(status.source, "corrupt");
  assert.deepStrictEqual(status.store.libraries, {},
    "损坏时必须返回空库并上报，否则用户会以为档案凭空回滚，且下次保存就覆盖掉损坏文件");
});

test("资源库路径的分隔符与结尾斜杠差异不会把同一个库拆成两个", () => {
  const store = storeApi.emptyStore();
  storeApi.setProfile(store, { path: "G:\\ZSPACE SYNC\\我的图库.library", name: "我的图库" }, {
    folderIds: ["f1"], displayName: "画师"
  });
  for (const variant of [
    "G:\\ZSPACE SYNC\\我的图库.library",
    "G:/ZSPACE SYNC/我的图库.library",
    "g:/zspace sync/我的图库.library/"
  ]) {
    assert.strictEqual(storeApi.listProfiles(store, variant).length, 1, `应能用 ${variant} 命中`);
  }
  assert.strictEqual(Object.keys(store.libraries).length, 1);
});

test("localStorage 写入失败会清掉过期副本", () => {
  let removed = false;
  const storage = {
    getItem() { return null; },
    setItem() { throw new Error("QuotaExceededError"); },
    removeItem() { removed = true; }
  };
  const result = storeApi.saveWithStatus(null, storage, storeApi.emptyStore(), null);
  assert.strictEqual(result.fallbackSaved, false);
  assert.strictEqual(removed, true, "配额写满时必须清掉旧键，避免下次加载恢复过期数据");
});

for (const dir of tempDirs) {
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log("store tests passed");
