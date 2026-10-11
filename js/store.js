(function initArtistLibraryStore(root, factory) {
  const core = root.ArtistProfileCore
    || (typeof require === "function" ? require("./core.js") : null);
  const automation = root.ArtistLibraryAutomation
    || (typeof require === "function" ? require("./automation.js") : null);
  const api = factory(core, automation);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ArtistProfileStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createArtistLibraryStore(core, automation) {
  "use strict";

  const STORE_VERSION = 2;
  const FILE_NAME = "library.json";
  const LEGACY_FILE_NAME = "profiles.json";
  const FALLBACK_KEY = "eagle-artist-library-store-v2";
  const LEGACY_FALLBACK_KEY = "eagle-artist-profile-store-v1";

  function emptyStore() {
    return { version: STORE_VERSION, libraries: {} };
  }

  // 资源库路径归一化后再当键：分隔符和结尾斜杠的差异不应把同一个库
  // 认成两个库（否则档案会整批"消失"）。normalizeStore 每次加载都会
  // 按此重键，旧数据下次保存时自动迁移，无需额外脚本。
  function libraryKey(libraryPath) {
    return String(libraryPath || "")
      .trim()
      .replace(/[\\/]+/g, "/")
      .replace(/\/+$/, "")
      .toLocaleLowerCase();
  }

  function migrateLibrary(value) {
    const source = value && typeof value === "object" ? value : {};
    const rawArtists = source.artists || source.profiles || {};
    const artists = {};
    for (const rawProfile of Object.values(rawArtists)) {
      // 0.6.0 的第一版曾把 contain 错当成默认值。该版尚未写入布局版本，
      // 因此只在首次迁移时把它恢复为 cover；用户之后主动选的完整显示会保留。
      const appearance = rawProfile && rawProfile.cardAppearance;
      const profileInput = !source.cardLayoutVersion && appearance && appearance.fitMode === "contain"
        ? { ...rawProfile, cardAppearance: { ...appearance, fitMode: "cover" } }
        : rawProfile;
      const profile = core.createProfile(profileInput);
      artists[profile.id] = profile;
    }
    const legacyAppearance = Object.values(rawArtists)
      .map((profile) => profile && profile.cardAppearance)
      .find((appearance) => appearance && (
        appearance.gradientStrength != null
        || appearance.gradientReach != null
        || appearance.gradientColor
      ));
    const legacyAngles = { left: 90, right: 270, top: 180, bottom: 0 };
    const strength = legacyAppearance ? Number(legacyAppearance.gradientStrength) : NaN;
    const reach = legacyAppearance ? Number(legacyAppearance.gradientReach) : NaN;
    const color = legacyAppearance && legacyAppearance.gradientColor;
    const migratedTheme = legacyAppearance ? {
      imageOpacity: 68,
      gradientAngle: legacyAngles[legacyAppearance.gradientDirection] == null
        ? 90
        : legacyAngles[legacyAppearance.gradientDirection],
      gradientStops: [
        { position: 0, color, opacity: Number.isFinite(strength) ? strength : 78 },
        {
          position: Number.isFinite(reach) ? Math.round(reach * 0.56) : 43,
          color,
          opacity: Number.isFinite(strength) ? Math.round(strength * 0.74) : 58
        },
        { position: Number.isFinite(reach) ? reach : 76, color, opacity: 0 }
      ]
    } : null;
    return {
      path: String(source.path || ""),
      name: String(source.name || ""),
      cardLayoutVersion: 2,
      cardTheme: core.normalizeCardTheme(source.cardTheme || migratedTheme),
      backgroundUpdates: automation.normalizeSettings(source.backgroundUpdates),
      artists
    };
  }

  function normalizeStore(value) {
    const source = value && typeof value === "object" ? value : {};
    const libraries = {};
    for (const [key, rawLibrary] of Object.entries(source.libraries || {})) {
      const library = migrateLibrary(rawLibrary);
      libraries[libraryKey(library.path) || key.toLocaleLowerCase()] = library;
    }
    return { version: STORE_VERSION, libraries };
  }

  function getStorageFile(eagleApi, libraryInfo) {
    if (typeof require !== "function") return "";
    const path = require("path");
    if (libraryInfo && libraryInfo.path) {
      return path.join(libraryInfo.path, ".eagle-artist-library", FILE_NAME);
    }
    const base = eagleApi && eagleApi.app && eagleApi.app.userDataPath;
    return base ? path.join(base, "EagleArtistProfile", LEGACY_FILE_NAME) : "";
  }

  function getLegacyStorageFile(eagleApi) {
    return getStorageFile(eagleApi, null);
  }

  // 读取结果区分三种状态：不存在 / 损坏 / 正常。
  // 旧实现把"损坏"也当成"不存在"，于是静默退回旧数据，
  // 下一次保存再把损坏文件直接覆盖，原始内容永久丢失。
  function readFromFile(filePath) {
    if (!filePath || typeof require !== "function") return { state: "missing" };
    const fs = require("fs");
    if (!fs.existsSync(filePath)) return { state: "missing" };
    try {
      return { state: "ok", store: normalizeStore(JSON.parse(fs.readFileSync(filePath, "utf8"))) };
    } catch (error) {
      return { state: "corrupt", error };
    }
  }

  function writeFileDurably(fs, filePath, text) {
    const descriptor = fs.openSync(filePath, "w");
    try {
      fs.writeFileSync(descriptor, text, "utf8");
      try {
        fs.fsyncSync(descriptor);
      } catch (_) {
        // 个别文件系统不支持 fsync，落盘顺序退化但写入本身仍然完成。
      }
    } finally {
      fs.closeSync(descriptor);
    }
  }

  // 原子写：先写临时文件并 fsync，再 rename 覆盖。
  // 同目录下的 rename 是原子操作，写到一半崩溃不会留下半个 JSON。
  function writeToFile(filePath, store) {
    if (!filePath || typeof require !== "function") {
      return { ok: false, error: new Error("当前环境不支持文件写入。") };
    }
    const fs = require("fs");
    const path = require("path");
    const tempPath = `${filePath}.tmp`;
    const backupPath = `${filePath}.bak`;
    const result = { ok: false, error: null, backedUp: false, preservedCorruptPath: "" };
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const existing = readFromFile(filePath);
      if (existing.state === "ok") {
        // 只备份能解析的文件，避免用损坏内容盖掉上一个好备份。
        try {
          fs.copyFileSync(filePath, backupPath);
          result.backedUp = true;
        } catch (_) {
          // 备份失败不阻断本次保存。
        }
      } else if (existing.state === "corrupt") {
        // 损坏文件留证据，不直接覆盖。
        const preserved = `${filePath}.corrupt-${Date.now()}`;
        try {
          fs.renameSync(filePath, preserved);
          result.preservedCorruptPath = preserved;
        } catch (_) {
          // 改名失败也要继续写入，至少保住新数据。
        }
      }
      writeFileDurably(fs, tempPath, `${JSON.stringify(store, null, 2)}\n`);
      fs.renameSync(tempPath, filePath);
      result.ok = true;
      return result;
    } catch (error) {
      try {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      } catch (_) {
        // 临时文件清理失败不影响错误上报。
      }
      result.error = error;
      return result;
    }
  }

  function readFallback(storage, key) {
    if (!storage) return null;
    try {
      const text = storage.getItem(key);
      return text ? normalizeStore(JSON.parse(text)) : null;
    } catch (_) {
      return null;
    }
  }

  // 入参已在 saveWithStatus 里规范化过，这里不再重复规范化。
  // 头像是内嵌的 base64，档案一多就会撞上 localStorage 的 ~5MB 配额；
  // 写失败时必须把旧键清掉，否则下次加载会把过期副本当成有效数据恢复。
  function writeFallback(storage, store) {
    if (!storage) return false;
    try {
      storage.setItem(FALLBACK_KEY, JSON.stringify(store));
      return true;
    } catch (_) {
      try {
        if (typeof storage.removeItem === "function") storage.removeItem(FALLBACK_KEY);
      } catch (__) {
        // 清理失败时也只能放弃回退副本。
      }
      return false;
    }
  }

  // 返回读取结果与来源，调用方可以据此提示用户；load() 保留旧签名。
  function loadWithStatus(eagleApi, storage, libraryInfo) {
    const libraryFile = getStorageFile(eagleApi, libraryInfo);
    const primary = readFromFile(libraryFile);
    if (primary.state === "ok") {
      return { store: primary.store, source: "library-file", filePath: libraryFile, corrupt: false };
    }
    // 主文件损坏时不静默退回旧数据：那会让用户以为档案凭空回滚，
    // 且下一次保存就把损坏文件盖掉。这里明确上报，由调用方决定怎么提示。
    const corrupt = primary.state === "corrupt";
    const legacyFile = getLegacyStorageFile(eagleApi);
    const legacy = readFromFile(legacyFile);
    if (!corrupt && legacy.state === "ok") {
      return { store: legacy.store, source: "legacy-file", filePath: legacyFile, corrupt: false };
    }
    const fallback = readFallback(storage, FALLBACK_KEY) || readFallback(storage, LEGACY_FALLBACK_KEY);
    if (!corrupt && fallback) {
      return { store: fallback, source: "local-storage", filePath: libraryFile, corrupt: false };
    }
    return {
      store: corrupt ? emptyStore() : (fallback || emptyStore()),
      source: corrupt ? "corrupt" : "empty",
      filePath: libraryFile,
      corrupt,
      error: primary.error || null
    };
  }

  function load(eagleApi, storage, libraryInfo) {
    return loadWithStatus(eagleApi, storage, libraryInfo).store;
  }

  // 返回结构化结果：调用方需要区分"写进资源库文件"和"只写进了 localStorage"。
  function saveWithStatus(eagleApi, storage, store, libraryInfo) {
    // 规范化只做一次。旧实现在 save / writeToFile / writeFallback 里各做一遍，
    // 每一遍都会对所有档案的全部更新记录重新排序。
    const normalized = normalizeStore(store);
    const filePath = getStorageFile(eagleApi, libraryInfo);
    const fileResult = filePath ? writeToFile(filePath, normalized) : { ok: false, error: null };
    const fallbackSaved = writeFallback(storage, normalized);
    return {
      ok: Boolean(fileResult.ok || fallbackSaved),
      fileSaved: Boolean(fileResult.ok),
      fallbackSaved,
      filePath,
      backedUp: Boolean(fileResult.backedUp),
      preservedCorruptPath: fileResult.preservedCorruptPath || "",
      error: fileResult.error || null
    };
  }

  function save(eagleApi, storage, store, libraryInfo) {
    return saveWithStatus(eagleApi, storage, store, libraryInfo).ok;
  }

  function ensureLibrary(store, libraryPath, libraryName) {
    const key = libraryKey(libraryPath);
    if (!key) throw new Error("无法识别当前 Eagle 资源库。");
    if (!store.libraries[key]) {
      store.libraries[key] = {
        path: String(libraryPath || ""),
        name: String(libraryName || ""),
        cardLayoutVersion: 2,
        cardTheme: core.normalizeCardTheme(),
        backgroundUpdates: automation.normalizeSettings(),
        artists: {}
      };
    }
    const library = store.libraries[key];
    if (!library.artists) library.artists = {};
    library.cardLayoutVersion = 2;
    library.cardTheme = core.normalizeCardTheme(library.cardTheme);
    library.backgroundUpdates = automation.normalizeSettings(library.backgroundUpdates);
    library.path = String(libraryPath || library.path || "");
    library.name = String(libraryName || library.name || "");
    return library;
  }

  function listProfiles(store, libraryPath) {
    const library = store.libraries[libraryKey(libraryPath)];
    if (!library || !library.artists) return [];
    return Object.values(library.artists)
      .map((profile) => core.createProfile(profile))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function getCardTheme(store, libraryPath) {
    const library = store.libraries[libraryKey(libraryPath)];
    return core.normalizeCardTheme(library && library.cardTheme);
  }

  function setCardTheme(store, libraryInfo, theme) {
    const library = ensureLibrary(store, libraryInfo.path, libraryInfo.name);
    library.cardTheme = core.normalizeCardTheme(theme);
    return library.cardTheme;
  }

  function getBackgroundUpdates(store, libraryPath) {
    const library = store.libraries[libraryKey(libraryPath)];
    return automation.normalizeSettings(library && library.backgroundUpdates);
  }

  function setBackgroundUpdates(store, libraryInfo, settings) {
    const library = ensureLibrary(store, libraryInfo.path, libraryInfo.name);
    library.backgroundUpdates = automation.normalizeSettings(settings);
    return library.backgroundUpdates;
  }

  function getProfile(store, libraryPath, profileOrFolderId) {
    const library = store.libraries[libraryKey(libraryPath)];
    if (!library || !library.artists) return null;
    if (library.artists[profileOrFolderId]) return core.createProfile(library.artists[profileOrFolderId]);
    const profile = Object.values(library.artists).find((entry) =>
      core.createProfile(entry).folderIds.includes(profileOrFolderId)
    );
    return profile ? core.createProfile(profile) : null;
  }

  function setProfile(store, libraryInfo, profileInput) {
    const library = ensureLibrary(store, libraryInfo.path, libraryInfo.name);
    const input = core.createProfile(profileInput);
    const previous = library.artists[input.id];
    const profile = core.createProfile({
      ...input,
      libraryPath: libraryInfo.path,
      createdAt: previous ? previous.createdAt : input.createdAt,
      updatedAt: Date.now()
    });
    if (!profile.folderIds.length) throw new Error("档案未关联文件夹。");
    library.artists[profile.id] = profile;
    return profile;
  }

  function removeProfile(store, libraryPath, profileOrFolderId) {
    const library = store.libraries[libraryKey(libraryPath)];
    if (!library || !library.artists) return false;
    const direct = library.artists[profileOrFolderId];
    const id = direct
      ? profileOrFolderId
      : Object.keys(library.artists).find((key) =>
        core.createProfile(library.artists[key]).folderIds.includes(profileOrFolderId)
      );
    if (!id) return false;
    delete library.artists[id];
    return true;
  }

  return {
    STORE_VERSION,
    FILE_NAME,
    LEGACY_FILE_NAME,
    FALLBACK_KEY,
    LEGACY_FALLBACK_KEY,
    emptyStore,
    libraryKey,
    normalizeStore,
    getStorageFile,
    load,
    loadWithStatus,
    save,
    saveWithStatus,
    ensureLibrary,
    listProfiles,
    getCardTheme,
    setCardTheme,
    getBackgroundUpdates,
    setBackgroundUpdates,
    getProfile,
    setProfile,
    removeProfile
  };
});
