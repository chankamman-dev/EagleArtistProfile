(function initArtistLibraryWindow() {
  "use strict";

  const core = window.ArtistProfileCore;
  const automation = window.ArtistLibraryAutomation;
  const storeApi = window.ArtistProfileStore;
  const connectors = window.ArtistLibraryConnectors;
  const harvest = window.ArtistLibraryHarvest;
  const auditor = window.ArtistLibraryAudit;
  const sound = window.ArtistLibraryFeedback.createPlayer({ storage: window.localStorage });
  const dissolve = window.ArtistLibraryDissolve;
  const tally = window.ArtistLibraryTally;
  const mascot = window.ArtistLibraryMascot;
  // 与 inspector.js 共用同一个键，用于跨窗口传递"要看哪位画师"。
  const FOCUS_KEY = "eagle-artist-library-focus";
  const LIBRARY_VIEW_KEY = "artistProfile.libraryView";
  const UPDATE_VIEW_KEY = "artistProfile.updateView";

  const state = {
    library: null,
    store: null,
    folders: [],
    view: "library",
    filter: "all",
    activeProfile: null,
    activeFolder: null,
    draft: null,
    themeDraft: null,
    cardEditorMode: "background",
    cardEditorOpen: false,
    gradientStopIndex: 0,
    gradientStopDrag: null,
    dirty: false,
    danbooruCandidates: [],
    toastTimer: null,
    folderDepths: new Map(),
    pickerRows: [],
    pickerIndex: 0,
    pickerChecked: new Set(),
    lastAutoFocusKey: "",
    invalidIdentityLabels: [],
    harvestCandidates: [],
    harvestSelected: new Set(),
    harvestDownloaded: new Set(),
    harvestQueue: null,
    libraryEpoch: 0,
    harvestDataVersion: 0,
    harvestSearchSession: 0,
    harvestCursor: null,
    searchClearing: false,
    libraryEntranceDone: false,
    harvestRenderedQuality: "",
    harvestRenderedVersion: -1,
    lightboxIndex: 0,
    harvestDetailLoadingId: "",
    harvestDetailError: "",
    cardDrag: null,
    backgroundTimer: 0,
    backgroundRun: null,
    contextGeneration: 0,
    auditResults: [],
    auditRunning: false,
    auditGeneration: 0,
    profileCheck: null,
    profileCheckRun: null,
    openGroups: new Set(), unreadOnly: false,
    activeUpdateDetail: null,
    detailLoadingId: "",
    detailError: "",
    viewScroll: { library: 0, updates: 0, harvest: 0, settings: 0 }
  };

  const dom = {};

  function bindDom() {
    for (const id of [
      "jumpQueue", "inboxSummary", "unreadOnly", "rangeToggle", "rangePanel", "rangeSummary", "profileOverview",
      "queuePanel", "queueToggle", "queueFilter", "queueProgress", "queueNoMatch",
      "pinButton", "mascotButton", "mascotBubble", "windowMinimizeButton", "windowMaximizeButton", "windowCloseButton", "addCurrentFolderButton", "refreshButton", "libraryName", "profileCount",
      "libraryColumnCount",
      "libraryCardWidth", "libraryCardWidthValue", "displaySettingsResetButton",
      "searchInput", "navArtistCount", "navUnreadCount", "filterAllCount", "filterXCount",
      "filterDanbooruCount", "filterUnlinkedCount", "libraryView", "updatesView", "settingsView",
      "settingsLibraryName", "settingsSoundEnabled",
      "statArtists", "statItems", "statUnfiled", "statUnread", "artistGrid",
       "emptyLibrary", "updateGrid", "emptyUpdates", "markAllReadButton", "saveAllUpdatesButton",
      "updatesFlatButton", "updatesGroupedButton", "drawerLayer",
      "backgroundUpdateEnabled", "backgroundUpdateInterval", "backgroundUpdateRunNow", "backgroundUpdateSummary",
      "backgroundUpdateState", "backgroundUpdateDot",
      "auditAvatars", "enrichRun", "avatarOffer", "avatarUse", "avatarCandidate", "avatarMessage", "avatarDismiss",
      "auditScope", "auditRunButton", "auditIntro", "auditStatus",
      "auditSummary", "auditGrid", "auditEmpty",
      "closeDrawerButton", "profileForm", "drawerTitle", "linkedFolders",
      "profileCheck", "profileCheckSummary", "profileCheckStatus", "profileCheckResults",
      "profileCheckButton", "profileCheckRetryButton",
      "avatarFromSelectionButton", "avatarFromFileButton", "avatarFromSourcesButton",
      "avatarSourceState", "avatarClearButton",
      "avatarFileInput", "displayName", "aliasList", "aliasInput", "addAliasButton",
      "cardStylePreview", "cardImageStatus", "cardStyleToggle", "cardStyleEditorContent", "cardBackgroundFromSelectionButton",
      "cardBackgroundFromFileButton", "cardBackgroundClearButton", "cardBackgroundFileInput",
      "cardZoom", "cardZoomValue", "cardPositionX", "cardPositionXValue",
      "cardPositionY", "cardPositionYValue", "cardCompositionResetButton", "cardEditorHint",
      "cardImageOpacity", "cardImageOpacityValue", "gradientStopTrack",
      "gradientStopColor", "gradientStopOpacity", "gradientStopOpacityValue",
      "gradientStopPosition", "gradientStopPositionValue", "cardThemeResetButton",
      "xDisconnected", "xConnected", "xProfileUrl", "connectXButton", "danbooruDisconnected",
      "danbooruConnected", "danbooruQuery", "searchDanbooruButton", "danbooruResults",
      "danbooruSearchState", "linkList", "addLinkButton", "note", "syncDescription", "deleteButton", "saveState",
      "openFolderButton", "saveButton", "toast",
      "pickFolderButton", "folderPickerLayer", "closePickerButton", "folderQuery",
      "onlyUnprofiled", "folderResults", "pickerEmpty", "pickerCount", "pickerConfirm",
      "harvestView", "navQueueCount", "harvestQuery", "harvestArtistPreset", "harvestLimit",
      "harvestMinScore", "harvestRating", "harvestExclude", "harvestFolder",
      "harvestSearchButton", "harvestSettings",
      "harvestConcurrency", "harvestDelay", "harvestStatus", "harvestCandidates",
      "harvestCandidateMeta", "harvestToggleAll", "harvestDownloadButton", "soundButton", "searchMirror", "searchGlow", "searchClear", "harvestGrid", "harvestSentinel", "harvestDiagnoseButton", "harvestDiagnosis",
      "harvestDiagnosisList", "harvestDiagnosisSummary", "harvestDiagnosisClose", "harvestZoom", "harvestQuality", "harvestFitToggle", "harvestLayoutToggle",
      "harvestLightbox", "lightboxImage", "lightboxTitle", "lightboxDetail", "lightboxPosition", "harvestDetailSidebar",
      "lightboxPick", "lightboxSave", "lightboxOpen", "lightboxSource", "lightboxDismiss", "lightboxPrev", "lightboxNext",
      "harvestQueueSection", "harvestQueueMeta", "harvestRetryButton", "harvestClearButton",
      "harvestCancelButton", "harvestQueueList", "harvestEmpty",
      "updateDetailLayer", "closeUpdateDetailButton", "updateDetailTitle", "updateDetailBody"
    ]) dom[id] = document.getElementById(id);
    dom.content = document.querySelector(".content");
  }

  async function applyTheme(theme) {
    const value = theme || (window.eagle && eagle.app ? await eagle.app.theme : "DARK");
    document.body.dataset.theme = value;
  }

  function profiles() {
    return storeApi.listProfiles(state.store, state.library && state.library.path);
  }

  function folderById(folderId) {
    if (!folderId) return null;
    return state.folders.find((folder) => folder.id === folderId) || null;
  }

  // state.folders 已是扁平化结果；仍留一层 getById 兜底，
  // 应对刚在 Eagle 里新建、本地缓存还没刷新的文件夹。
  async function resolveFolder(folderId) {
    if (!folderId) return null;
    const cached = folderById(folderId);
    if (cached) return cached;
    try {
      return (await eagle.folder.getById(folderId)) || null;
    } catch (_) {
      return null;
    }
  }

  function unreadUpdates(profile) {
    return core.createProfile(profile).updates.filter((entry) => !entry.seen).length;
  }

  function allUpdates() {
    return profiles().flatMap((profile) =>
      profile.updates.map((update) => ({ profile, update }))
    ).sort((a, b) => String(b.update.indexedAt).localeCompare(String(a.update.indexedAt)));
  }

  function pendingSuggestionCount() {
    return state.auditResults.reduce((sum, result) => sum + (result.suggestions || []).length, 0);
  }

  function avatarSource(profile) {
    const avatar = core.createProfile(profile).avatar;
    return avatar && (avatar.dataUrl || avatar.url);
  }

  function avatarMarkup(profile, className) {
    const normalized = core.createProfile(profile);
    const name = normalized.displayName || "?";
    const initial = core.escapeHtml(name.slice(0, 1).toUpperCase());
    const source = avatarSource(normalized);
    if (source) {
      return `<div class="avatar${className ? ` ${className}` : ""}"><img src="${core.escapeHtml(source)}" alt=""></div>`;
    }
    // 色相继承自卡片（cardAppearanceStyle 已写入 --avatar-hue）。
    // 抽屉等卡片外的用法拿不到继承值，这里补一个同源的兜底。
    return `<div class="avatar avatar--initial${className ? ` ${className}` : ""}"
      style="--avatar-hue-self:${core.avatarHue(name)}"><span>${initial}</span></div>`;
  }

  // 来源标签是可点的：直接打开对应主页。只有展示作用不符合使用直觉。
  const VISIBLE_CHIPS = 2;

  function sourceChips(profile) {
    const identities = core.dedupeIdentities(profile);
    if (!identities.length) return '<span class="source-chip"><i></i>尚未连接</span>';
    // 全部渲染出来，第 3 个起由 CSS 隐藏。
    // 这样"展开"只是切一个 class，不必重建 DOM —— 重建会让卡片背景图重新加载。
    const chips = identities.map((identity) => {
      const label = core.escapeHtml(identity.label);
      if (!identity.profileUrl) {
        return `<span class="source-chip${identity.status === "confirmed" ? " is-confirmed" : ""}"><i></i>${label}</span>`;
      }
      return `
        <button class="source-chip source-chip--link${identity.status === "confirmed" ? " is-confirmed" : ""}"
          type="button" data-open-link="${core.escapeHtml(identity.profileUrl)}"
          title="打开 ${label}：${core.escapeHtml(identity.profileUrl)}">
          <i></i>${label}
        </button>
      `;
    });
    if (identities.length > VISIBLE_CHIPS) {
      const hiddenLabels = identities.slice(VISIBLE_CHIPS).map((identity) => identity.label).join("、");
      chips.push(`
        <button class="source-chip source-chip--more" type="button" data-toggle-sources
          aria-expanded="false" title="还有：${core.escapeHtml(hiddenLabels)}">
          <span class="source-chip__ellipsis" aria-hidden="true"></span>
          <span class="source-chip__sr">展开全部 ${identities.length} 个来源</span>
        </button>`);
    }
    return chips.join("");
  }

  // 展开态覆盖在卡片下半部（卡片是固定高度且 overflow:hidden，
  // 原地撑开会被裁切）。同时只允许一张展开，否则满屏都是浮层。
  function collapseAllSourceChips(except) {
    dom.artistGrid.querySelectorAll(".artist-card__sources.is-expanded").forEach((row) => {
      if (row === except) return;
      row.classList.remove("is-expanded", "is-appearing");
      row.querySelector("[data-toggle-sources]")?.setAttribute("aria-expanded", "false");
    });
  }

  function toggleSourceChips(button) {
    const row = button.closest(".artist-card__sources");
    if (!row) return;
    const next = !row.classList.contains("is-expanded");
    collapseAllSourceChips(row);
    row.classList.toggle("is-expanded", next);
    button.setAttribute("aria-expanded", String(next));
    if (!next) {
      row.classList.remove("is-appearing");
      return;
    }
    // 先落到起始态，隔一帧再摘掉 —— 同帧内改两次 class 不会产生过渡。
    row.classList.add("is-appearing");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => row.classList.remove("is-appearing"));
    });
  }

  function cardImageSource(profile, automaticPreview) {
    const appearance = core.normalizeCardAppearance(profile && profile.cardAppearance);
    const custom = appearance.image && (appearance.image.dataUrl || appearance.image.url);
    return custom || automaticPreview || "";
  }

  function currentCardTheme() {
    if (state.themeDraft) return core.normalizeCardTheme(state.themeDraft);
    return storeApi.getCardTheme(state.store, state.library && state.library.path);
  }

  function hexToRgb(color) {
    const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color || "");
    return match
      ? [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)]
      : [21, 27, 31];
  }

  function cardAppearanceStyle(profile, themeInput) {
    const appearance = core.normalizeCardAppearance(profile && profile.cardAppearance);
    const theme = core.normalizeCardTheme(themeInput || currentCardTheme());
    const stops = theme.gradientStops.map((stop) => {
      const rgb = hexToRgb(stop.color);
      return `rgba(${rgb.join(",")},${(stop.opacity / 100).toFixed(2)}) ${stop.position}%`;
    }).join(",");
    const fit = appearance.fitMode === "free" ? "contain" : appearance.fitMode;
    // object-position 只在图片该轴存在裁切余量时生效。用真实图层平移才能让
    // 横向/纵向焦点在任意宽高比下都可见，底层铺满图负责避免移动后露空。
    const shiftX = appearance.offsetX;
    const shiftY = appearance.offsetY;
    return [
      // 色相提到卡片级：头像、hover 边框、抬起时的光晕共用同一个色相，
      // 让每张卡有细微的个体差异又保持系统感。色相由名字决定，稳定不跳变。
      `--avatar-hue:${core.avatarHue(profile && profile.displayName)}`,
      `--card-bg-scale:${appearance.zoom}`,
      `--card-bg-fit:${fit}`,
      `--card-bg-x:${shiftX.toFixed(2)}%`,
      `--card-bg-y:${shiftY.toFixed(2)}%`,
      `--card-image-opacity:${(theme.imageOpacity / 100).toFixed(2)}`,
      `--card-fill-opacity:${(theme.imageOpacity / 100 * 0.32).toFixed(2)}`,
      `--card-gradient:linear-gradient(${theme.gradientAngle}deg,${stops})`
    ].join(";");
  }

  function artistCardMarkup(profileInput, options) {
    const profile = core.createProfile(profileInput);
    const config = options || {};
    const folder = config.folder || null;
    const name = profile.displayName || "未命名画师";
    const aliasText = profile.aliases.filter((alias) => alias !== name).join(" · ");
    const fallback = folder && folder.name !== name ? folder.name : "";
    const subtitle = aliasText || fallback;
    const unread = unreadUpdates(profile);
    const checked = profile.identities.map((entry) => entry.lastCheckedAt).filter(Boolean);
    const source = cardImageSource(profile, config.automaticPreview);
    const id = core.escapeHtml(profile.id);
    const previewMode = Boolean(config.previewMode);
    const cardAttributes = previewMode
      ? 'aria-hidden="true"'
      : `data-profile-id="${id}" data-open-folder="${id}" role="button" tabindex="0" aria-label="在 Eagle 中打开 ${core.escapeHtml(name)} 的文件夹"`;
    return `
      <div class="artist-card${previewMode ? " artist-card--style-preview" : ""}" ${cardAttributes}
        style="${cardAppearanceStyle(profile, config.theme)}">
        <div class="artist-card__preview" aria-hidden="true">
          <img class="artist-card__preview-fill"${source ? ` src="${core.escapeHtml(source)}"` : ""} alt="">
          <img class="artist-card__preview-image"${source ? ` src="${core.escapeHtml(source)}"` : ""} alt="">
          <div class="artist-card__preview-shade"></div>
        </div>
        <div class="artist-card__head">
          ${avatarMarkup(profile)}
          <div class="artist-card__identity">
            <strong>${core.escapeHtml(name)}</strong>
            ${subtitle ? `<span>${core.escapeHtml(subtitle)}</span>` : ""}
          </div>
          ${unread ? `<span class="unread-badge">${unread}</span>` : ""}
        </div>
        <div class="artist-card__sources"><div class="artist-card__sources-inner">${sourceChips(profile)}</div></div>
        <div class="artist-card__meta">
          <button class="artist-card__settings" type="button" data-edit-profile-id="${id}"
            ${previewMode ? 'tabindex="-1"' : ""}>设置</button>
          <span class="artist-card__count" data-count-for="${id}">${
            countCache.has(profile.id) ? core.formatItemCount(countCache.get(profile.id)) : ""
          }</span>
          ${cardStatusMarkup(profile)}
          <div class="artist-card__actions">
            <button class="artist-card__act" type="button" data-harvest-id="${id}"
              ${previewMode ? 'tabindex="-1"' : ""} title="去采集这位画师的新作品"
              aria-label="采集 ${core.escapeHtml(name)} 的作品">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10"/><path d="m8 11 4 4 4-4"/><path d="M5 18h14"/></svg>
            </button>
            <button class="artist-card__act" type="button" data-check-updates-id="${id}"
              ${previewMode ? 'tabindex="-1"' : ""} title="检查 Danbooru 新收录"
              aria-label="检查 ${core.escapeHtml(name)} 的新收录">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.34 5.66M20 5v6h-6"/></svg>
            </button>
            </div>
        </div>
      </div>
    `;
  }

  function cardStatusMarkup(profile) {
    if (core.cardStatusLevel(profile) !== "stale") return "";
    const last = core.lastCheckedAt(profile);
    const days = Math.max(1, Math.floor((Date.now() - last) / 86400000));
    return `<span class="artist-card__status is-stale">${days} 天未检查</span>`;
  }

  function profileMatchesFilter(profile) {
    if (state.filter === "all") return true;
    if (state.filter === "unlinked") return profile.identities.length === 0;
    return core.profileHasPlatform(profile, state.filter);
  }

  function libraryViewPrefs() {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(LIBRARY_VIEW_KEY) || "{}");
      const columns = [0, 3, 4, 5, 6, 7].includes(Number(parsed.columns)) ? Number(parsed.columns) : 0;
      const width = clamp(Number(parsed.width) || 238, 190, 340);
      return { columns, width };
    } catch (_) {
      return { columns: 0, width: 238 };
    }
  }

  function applyLibraryView(prefsInput) {
    const prefs = {
      columns: [0, 3, 4, 5, 6, 7].includes(Number(prefsInput.columns)) ? Number(prefsInput.columns) : 0,
      width: clamp(Number(prefsInput.width) || 238, 190, 340)
    };
    dom.libraryColumnCount.value = String(prefs.columns);
    dom.libraryCardWidth.value = String(Math.round(prefs.width));
    dom.libraryCardWidthValue.value = `${Math.round(prefs.width)} px`;
    dom.libraryCardWidth.disabled = prefs.columns > 0;
    dom.artistGrid.style.gridTemplateColumns = prefs.columns
      ? `repeat(${prefs.columns}, minmax(0, 1fr))`
      : `repeat(auto-fill, minmax(${prefs.width}px, 1fr))`;
    try {
      window.localStorage.setItem(LIBRARY_VIEW_KEY, JSON.stringify(prefs));
    } catch (_) {
      // 显示设置写入失败不影响 Library 的主要功能。
    }
  }

  const tallyState = new Map();
  const tallyFrames = new Map();

  function paintTally(node, value, suffix) {
    const key = node.id;
    const previous = tallyState.get(key);
    const text = (n) => `${n}${suffix || ""}`;
    if (!tally.shouldAnimate(previous, value, { reducedMotion: prefersReducedMotion() })) {
      tallyState.set(key, value);
      node.textContent = Number.isFinite(Number(value)) ? text(value) : String(value);
      return;
    }
    // 作品数是逐个画师异步到达的，每次到达都会重渲染。
    // 不取消上一轮就会有多个 rAF 循环同时写同一个节点 ——
    // 最后结束的那个不一定是最新的，数字会停在中途的旧值。
    const running = tallyFrames.get(key);
    if (running) cancelAnimationFrame(running.frame);
    if (running) clearTimeout(running.guard);

    // 页面不可见时 rAF 完全停摆（实测 500ms 内 0 帧）——
    // 插件窗口被遮挡或切后台都会命中，动画会永远卡在中途。
    if (document.hidden) {
      const direct = Number(value);
      tallyState.set(key, direct);
      node.textContent = text(direct);
      return;
    }
    // 从「屏幕上此刻的数字」起步，而不是上一次的目标值，
    // 这样被打断时不会跳回去重数。
    const shown = parseInt(String(node.textContent).replace(/[^0-9-]/g, ""), 10);
    const from = Number.isFinite(shown) ? shown : 0;
    const to = Number(value);
    tallyState.set(key, to);
    const duration = tally.durationFor(Math.abs(to - from));
    const started = performance.now();
    const step = (now) => {
      const elapsed = now - started;
      node.textContent = text(tally.valueAt(from, to, elapsed, duration));
      if (elapsed < duration) {
        tallyFrames.set(key, { frame: requestAnimationFrame(step), guard });
      } else {
        clearTimeout(guard);
        tallyFrames.delete(key);
      }
    };
    // 兜底：rAF 若中途被挂起（切后台、窗口被遮挡），到点直接落到终值，
    // 绝不把一个中途的数字留在屏幕上冒充结果。
    const guard = window.setTimeout(() => {
      const pending = tallyFrames.get(key);
      if (pending) cancelAnimationFrame(pending.frame);
      tallyFrames.delete(key);
      node.textContent = text(to);
    }, duration + 400);
    tallyFrames.set(key, { frame: requestAnimationFrame(step), guard });
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function renderStats() {
    const items = profiles();
    const unread = items.reduce((sum, profile) => sum + unreadUpdates(profile), 0);
    const xCount = items.filter((profile) => core.profileHasPlatform(profile, "x")).length;
    const danbooruCount = items.filter((profile) => core.profileHasPlatform(profile, "danbooru")).length;
    const unlinkedCount = items.filter((profile) => profile.identities.length === 0).length;

    dom.profileCount.textContent = items.length;
    dom.navArtistCount.textContent = items.length;
    dom.navUnreadCount.textContent = unread + pendingSuggestionCount();
    refreshMascot();
    dom.filterAllCount.textContent = items.length;
    dom.filterXCount.textContent = xCount;
    dom.filterDanbooruCount.textContent = danbooruCount;
    dom.filterUnlinkedCount.textContent = unlinkedCount;
    paintTally(dom.statArtists, items.length);
    paintTally(dom.statUnread, unread);
    // 作品总数依赖逐张异步查询，先显示已知部分，随卡片计数陆续补齐；
    // 没数完时加省略号，避免把不完整的数字当成确定值。
    const counted = items.map((profile) => countCache.get(profile.id))
      .filter((value) => Number.isFinite(value));
    const totalItems = counted.reduce((sum, value) => sum + value, 0);
    if (counted.length) paintTally(dom.statItems, totalItems, counted.length < items.length ? "…" : "");
    else dom.statItems.textContent = "—";
    // 未建档文件夹：提示资源库里还有多少素材没被纳入画师索引。
    const filed = new Set(items.flatMap((profile) => profile.folderIds));
    if (state.folders.length) paintTally(dom.statUnfiled, state.folders.filter((folder) => !filed.has(folder.id)).length);
    else dom.statUnfiled.textContent = "—";
  }

  function renderLibrary() {
    renderStats();
    const query = dom.searchInput.value;
    const items = profiles()
      .filter((profile) => core.matchProfile(profile, query))
      .filter(profileMatchesFilter);

    dom.artistGrid.innerHTML = items.map((profile) => artistCardMarkup(profile, {
      folder: folderById(profile.primaryFolderId),
      automaticPreview: previewCache.get(profile.id),
      theme: currentCardTheme()
    })).join("");

    // 入场只做一次。搜索、筛选、切视图都会走到这里，
    // 每次都 stagger 会让高频操作平白多出一截等待，反而成为负担。
    if (!state.libraryEntranceDone && items.length) {
      state.libraryEntranceDone = true;
      dom.artistGrid.classList.add("is-entering");
      // 逐张延迟，整体封顶 200ms —— 33 张卡不能一张排 30ms
      const step = Math.max(1, Math.min(14, Math.floor(200 / items.length)));
      Array.from(dom.artistGrid.children).forEach((card, index) => {
        card.style.setProperty("--enter-delay", `${index * step}ms`);
      });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          dom.artistGrid.classList.remove("is-entering");
          // 入场结束后必须清掉延迟：它会继续作用于 hover，
          // 导致悬停最多要等 200ms 才响应，手感发粘。
          setTimeout(() => {
            Array.from(dom.artistGrid.children)
              .forEach((card) => card.style.removeProperty("--enter-delay"));
          }, 460);
        });
      });
    }

    dom.emptyLibrary.hidden = items.length > 0;
    loadCardPreviews(items);
    loadCardCounts(items);
  }

  // 卡片右侧的作品预览：每位画师取一张代表图，按档案 ID 缓存，
  // 渲染后异步补上，避免每次搜索都重新向 Eagle 要数据。
  // 作品数与预览图同一套缓存模式：按档案 ID 存，渲染后异步补上，
  // 搜索/筛选重渲染时直接命中，不会重复查询 Eagle。
  const countCache = new Map();

  async function loadCardCounts(items) {
    for (const profile of items) {
      if (countCache.has(profile.id) || !profile.folderIds.length) continue;
      countCache.set(profile.id, null);            // 占位，避免并发重复查询
      try {
        const count = await eagle.item.count({ folders: profile.folderIds });
        countCache.set(profile.id, count);
        const node = dom.artistGrid.querySelector(
          `[data-count-for="${CSS.escape(profile.id)}"]`
        );
        if (node) node.textContent = core.formatItemCount(count);
        if (state.draft?.id === profile.id) renderOverview();
        renderStats();
      } catch (_) {
        // 数不出来就留空，不影响其它信息。
      }
    }
  }

  const previewCache = new Map();

  async function loadCardPreviews(items) {
    for (const profile of items) {
      if (core.normalizeCardAppearance(profile.cardAppearance).image) continue;
      if (previewCache.has(profile.id) || !profile.folderIds.length) continue;
      previewCache.set(profile.id, "");
      try {
        const found = await eagle.item.get({ folders: profile.folderIds, limit: 1 });
        const item = Array.isArray(found) ? found[0] : null;
        const url = item ? (item.thumbnailURL || item.fileURL || "") : "";
        if (!url) continue;
        previewCache.set(profile.id, url);
        const nodes = dom.artistGrid.querySelectorAll(
          `.artist-card[data-profile-id="${CSS.escape(profile.id)}"] .artist-card__preview-fill,
           .artist-card[data-profile-id="${CSS.escape(profile.id)}"] .artist-card__preview-image`
        );
        nodes.forEach((node) => { node.src = url; });
        if (state.draft && state.draft.id === profile.id && !state.draft.cardAppearance.image) {
          renderCardAppearancePreview();
        }
      } catch (_) {
        // 取不到预览就保持纯色卡片，不影响其它功能。
      }
    }
  }

  function updateView() {
    try {
      const value = JSON.parse(window.localStorage.getItem(UPDATE_VIEW_KEY) || "{}");
      return value.layout === "flat" ? "flat" : "grouped";
    } catch (_) {
      return "grouped";
    }
  }

  function setUpdateView(layout) {
    const value = layout === "flat" ? "flat" : "grouped";
    try {
      window.localStorage.setItem(UPDATE_VIEW_KEY, JSON.stringify({ layout: value }));
    } catch (_) { /* 显示偏好写入失败不影响收件箱 */ }
    renderUpdates();
  }

  function setFold(button, panel, open) {
    button.setAttribute("aria-expanded", String(open));
    panel.inert = !open;
    panel.classList.toggle("is-open", open);
  }

  function visibleUpdate(update) {
    return !state.unreadOnly || !update.seen;
  }

  function toggleUpdateGroup(profileId) {
    const summary = dom.updateGrid.querySelector(`.update-group__summary[data-toggle-update-group="${CSS.escape(profileId)}"]`);
    if (!summary) return;
    const group = summary.closest(".update-group");
    const panel = group.querySelector(".fold");
    const open = !group.classList.contains("is-expanded");
    if (open && !panel.querySelector(".update-card")) {
      const entries = allUpdates().filter(row => row.profile.id === profileId && visibleUpdate(row.update));
      panel.querySelector(".update-group__grid").innerHTML = entries.map(({profile, update}) => updateCardMarkup(profile, update)).join("");
    }
    if (open) state.openGroups.add(profileId);
    else state.openGroups.delete(profileId);
    group.classList.toggle("is-expanded", open);
    setFold(summary, panel, open);
    const strip = group.querySelector(".update-group__marquee");
    if (strip) {
      strip.setAttribute("aria-expanded", String(open));
      strip.setAttribute("aria-label", (open ? "收起" : "展开") + summary.innerText);
    }
  }

  function updateAspectRatio(update) {
    const width = Number(update && update.width);
    const height = Number(update && update.height);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) return "3 / 4";
    return `${width} / ${height}`;
  }

  function updateMarqueeMarkup(profile, updates) {
    const previews = updates.filter((update) => update.previewUrl).slice(0, 6);
    if (!previews.length) return "";
    // 复制一轮是为了让队列无缝回到起点；视觉只用于“谁更新了”的扫读，
    // 具体构图仍应在展开后的完整瀑布流里判断。
    const loop = previews.concat(previews);
    const profileId = core.escapeHtml(profile.id);
    return `<button class="update-group__marquee" type="button" data-toggle-update-group="${profileId}"
      aria-expanded="${state.openGroups.has(profile.id)}"
      aria-label="${state.openGroups.has(profile.id) ? "收起" : "展开"} ${core.escapeHtml(profile.displayName || "创作者")} 的 ${updates.length} 条新收录">
      <span class="update-group__marquee-track">${loop.map((update) =>
        `<span class="update-group__marquee-item"><img alt="" loading="lazy" referrerpolicy="no-referrer"
          src="${core.escapeHtml(update.previewUrl)}" data-preview-src="${core.escapeHtml(update.previewUrl)}"></span>`
      ).join("")}</span>
    </button>`;
  }

  // 作品卡只在用户主动进入某位创作者后出现；默认收件箱先回答“谁有事需要处理”。
  function updateCardMarkup(profile, update) {
    const saved = Boolean(update.savedToEagle);
    const id = core.escapeHtml(update.id);
    const pid = core.escapeHtml(profile.id);
    const tags = [...(update.characterTags || []), ...(update.workTags || [])].slice(0, 6);
    return `
      <article class="update-card${update.seen ? "" : " is-unread"}${saved ? " is-saved" : ""}"
        data-update-id="${id}" style="--update-ratio: ${updateAspectRatio(update)}">
        <button class="update-card__tile" type="button" data-toggle-update="${id}" data-profile-id="${pid}"
          aria-expanded="false" aria-label="展开 #${core.escapeHtml(update.externalId)} 的详情">
          <span class="update-card__image">
            ${update.previewUrl
              ? `<img alt="" loading="lazy" referrerpolicy="no-referrer"
                   src="${core.escapeHtml(update.previewUrl)}"
                   data-preview-src="${core.escapeHtml(update.previewUrl)}">`
              : `<span class="update-card__image-empty">无预览</span>`}
          </span>
          ${update.seen ? "" : `<span class="update-card__flag">新</span>`}
          ${saved ? `<span class="update-card__tick" title="已保存至 Eagle">✓</span>` : ""}
          <span class="update-card__cap">
            <b>${core.escapeHtml(profile.displayName)}</b>
            <i>#${core.escapeHtml(update.externalId)} · ${core.escapeHtml(core.formatDate(update.indexedAt))}</i>
          </span>
        </button>
        <div class="update-card__panel">
          <div class="update-card__panel-inner">
            ${tags.length ? `<div class="update-card__tags">${
              tags.map((tag) => `<span>${core.escapeHtml(tag)}</span>`).join("")
            }</div>` : ""}
            <div class="update-card__actions">
              <button class="update-card__save${saved ? " is-saved" : ""}" type="button"
                data-save-update="${id}" data-profile-id="${pid}"
                ${saved ? "disabled" : ""}>${saved ? "已在库中" : "保存到 Eagle"}</button>
              <button type="button" data-open-update="${core.escapeHtml(update.pageUrl)}">Danbooru</button>
              ${update.sourceUrl ? `<button type="button" data-open-update="${core.escapeHtml(update.sourceUrl)}">原始来源</button>` : ""}
              <button type="button" data-mark-update="${id}" data-profile-id="${pid}">${update.seen ? "标为未读" : "标为已读"}</button>
              <button type="button" data-profile-id="${pid}" data-edit-profile>档案</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderUpdates() {
    const all = allUpdates();
    const entries = all.filter(({update}) => visibleUpdate(update));
    dom.inboxSummary.textContent = `${new Set(all.map(row => row.profile.id)).size} 位画师　·　${all.length} 件作品　·　${all.filter(row => !row.update.seen).length} 条未读`;
    const layout = updateView();
    dom.updatesFlatButton.classList.toggle("is-active", layout === "flat");
    dom.updatesGroupedButton.classList.toggle("is-active", layout === "grouped");
    dom.updatesFlatButton.setAttribute("aria-pressed", String(layout === "flat"));
    dom.updatesGroupedButton.setAttribute("aria-pressed", String(layout === "grouped"));
    dom.updateGrid.classList.toggle("is-grouped", layout === "grouped");

    if (layout === "flat") {
      dom.updateGrid.innerHTML = entries.map(({ profile, update }) =>
        updateCardMarkup(profile, update)
      ).join("");
    } else {
      const groups = new Map();
      for (const entry of entries) {
        if (!groups.has(entry.profile.id)) groups.set(entry.profile.id, { profile: entry.profile, updates: [] });
        groups.get(entry.profile.id).updates.push(entry.update);
      }
      dom.updateGrid.innerHTML = Array.from(groups.values()).map(({ profile, updates }) => {
        const unread = updates.filter((update) => !update.seen).length;
        const unsaved = updates.filter((update) => !update.savedToEagle).length;
        const isExpanded = state.openGroups.has(profile.id);
        const newest = updates[0];
        const marquee = updateMarqueeMarkup(profile, updates);
        const profileId = core.escapeHtml(profile.id);
        return `
          <section class="update-group${isExpanded ? " is-expanded" : ""}">
            <header class="update-group__header">
              <button class="update-group__summary" type="button" data-toggle-update-group="${profileId}" aria-expanded="${isExpanded}">
                ${avatarMarkup(profile, "avatar--small")}
                <span class="update-group__identity">
                  <strong>${core.escapeHtml(profile.displayName || "未命名创作者")}</strong>
                  <span>${updates.length} 件${unread ? ` · <b>${unread} 未读</b>` : ""}</span>
                </span>
                <span class="update-group__latest">最新 ${core.escapeHtml(core.formatDate(newest.indexedAt))}</span>
                <i class="fold-arrow" aria-hidden="true"></i>
              </button>
              ${marquee || `<span></span>`}
              <div class="update-group__actions">
                ${unsaved ? `<button class="button button--secondary button--compact" type="button" data-save-update-group="${profileId}">保存 ${unsaved} 项</button>` : "<span class=\"update-group__saved\">已全部入库</span>"}
                <button class="text-button" type="button" data-profile-id="${profileId}" data-edit-profile>档案</button>
              </div>
            </header>
            <div class="fold${isExpanded ? " is-open" : ""}" ${isExpanded ? "" : "inert"}><div><div class="update-group__content">
              <div class="update-group__content-head"><span>点击作品查看标签、来源与单项操作</span><span>${unsaved ? `${unsaved} 项未入库` : "本组已入库"}</span></div>
              <div class="update-group__grid">${isExpanded ? updates.map((update) => updateCardMarkup(profile, update)).join("") : ""}</div>
            </div></div></div>
          </section>`;
      }).join("");
    }
    dom.emptyUpdates.hidden = entries.length > 0;
    dom.markAllReadButton.disabled = !entries.some(({ update }) => !update.seen);
    const unsaved = entries.filter(({ update }) => !update.savedToEagle).length;
    dom.saveAllUpdatesButton.disabled = !unsaved;
    dom.saveAllUpdatesButton.textContent = unsaved ? `保存${state.unreadOnly ? "未读" : "全部"}未入库（${unsaved}）` : "保存全部未入库";
    renderBackgroundUpdates();
    renderStats();
  }

  function formatBackgroundTime(value) {
    if (!value) return "尚未安排";
    return new Intl.DateTimeFormat("zh-CN", {
      month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false
    }).format(new Date(value));
  }

  function backgroundSettings() {
    return storeApi.getBackgroundUpdates(state.store, state.library && state.library.path);
  }

  function renderBackgroundUpdates() {
    if (!state.store || !state.library) return;
    const settings = backgroundSettings();
    const card = dom.backgroundUpdateDot.closest(".background-service");
    card.classList.toggle("is-enabled", settings.enabled);
    card.classList.toggle("is-running", Boolean(state.backgroundRun));
    dom.backgroundUpdateEnabled.checked = settings.enabled;
    dom.backgroundUpdateInterval.value = String(settings.intervalHours);
    dom.backgroundUpdateInterval.disabled = !settings.enabled || Boolean(state.backgroundRun);
    dom.backgroundUpdateRunNow.disabled = Boolean(state.backgroundRun);
    dom.backgroundUpdateRunNow.textContent = state.backgroundRun ? "正在检查…" : "立即检查";
    if (state.backgroundRun) {
      dom.backgroundUpdateState.textContent = "正在逐个检查已绑定来源；完成后只发送一条汇总提醒。";
      dom.backgroundUpdateSummary.textContent = "正在检查已绑定来源…";
      return;
    }
    const result = settings.lastResult;
    const last = settings.lastRunAt
      ? `上次 ${formatBackgroundTime(settings.lastRunAt)}：检查 ${result.checked} 位，新增 ${result.newCount} 条${result.failed ? `，失败 ${result.failed} 位` : ""}。`
      : "尚未执行过后台检查。";
    dom.backgroundUpdateState.textContent = settings.enabled
      ? `${last} 下次 ${formatBackgroundTime(automation.dueAt(settings))}。`
      : `${last} 当前已关闭，不会发起网络请求。`;
    dom.backgroundUpdateSummary.textContent = settings.enabled
      ? `已启用 · ${last}`
      : "未启用，不会发起网络请求。";
  }

  function auditSuggestionMarkup(result, suggestion) {
    const action = suggestion.kind === "danbooru" ? "验证"
      : suggestion.kind === "avatar" ? "使用"
      : "应用";
    return `
      <div class="audit-suggestion">
        ${suggestion.kind === "avatar" ? `<img class="audit-face" loading="lazy" alt="头像预览" src="${core.escapeHtml(suggestion.value)}">` : ""}
        <div class="audit-suggestion__copy">
          <strong>${core.escapeHtml(suggestion.label)}</strong>
          <span>${core.escapeHtml(suggestion.evidence)}</span>
        </div>
        <div class="audit-suggestion__actions">
          <button class="button button--secondary button--compact" type="button"
            data-audit-profile="${core.escapeHtml(result.profileId)}"
            data-audit-suggestion="${core.escapeHtml(suggestion.id)}">${action}</button>
          <button class="text-button text-button--muted" type="button"
            data-ignore-audit-profile="${core.escapeHtml(result.profileId)}"
            data-ignore-audit-suggestion="${core.escapeHtml(suggestion.id)}">忽略</button>
        </div>
      </div>`;
  }

  function auditResultMarkup(result) {
    const profile = profiles().find((entry) => entry.id === result.profileId);
    if (!profile) return "";
    const tags = result.topTags.map((entry) =>
      `<span>${core.escapeHtml(entry.tag)} · ${Math.round(entry.confidence * 100)}%</span>`).join("");
    const body = result.suggestions.length || result.gaps.length
      ? `${result.suggestions.map((entry) => auditSuggestionMarkup(result, entry)).join("")}
         ${result.gaps.map((gap) => `<div class="audit-gap">${core.escapeHtml(gap.label)}</div>`).join("")}`
      : `<div class="audit-card__complete">现有客观资料没有发现明显缺口</div>`;
    return `
      <article class="audit-card" data-audit-result="${core.escapeHtml(result.profileId)}">
        <div class="audit-card__identity">
          <div class="audit-card__head">
            ${avatarMarkup(profile)}
            <div><strong>${core.escapeHtml(profile.displayName || "未命名创作者")}</strong>
              <span>扫描 ${result.scannedItems} 张 · ${result.parsedItems} 张文件名可解析</span></div>
          </div>
          ${tags ? `<div class="audit-card__tags">${tags}</div>` : ""}
        </div>
        <div class="audit-card__body">${body}</div>
      </article>`;
  }

  function renderAudit() {
    const results = state.auditResults;
    const summary = auditor.summarize(results);
    const unread = profiles().reduce((sum, profile) => sum + unreadUpdates(profile), 0);
    dom.navUnreadCount.textContent = unread + summary.suggestions;
    refreshMascot();
    dom.auditGrid.innerHTML = results.map(auditResultMarkup).join("");
    dom.auditEmpty.hidden = state.auditRunning || results.length > 0;
    dom.auditSummary.hidden = !results.length;
    dom.auditSummary.innerHTML = results.length
      ? `<span><b>${summary.profiles}</b> 位已扫描</span><span><b>${summary.scannedItems}</b> 张素材取样</span><span><b>${summary.suggestions}</b> 条可确认建议</span><span><b>${summary.gaps}</b> 项仍缺证据</span>`
      : "";
    dom.auditRunButton.disabled = state.auditRunning;
    dom.auditAvatars.disabled = dom.auditScope.disabled = state.auditRunning;
    dom.enrichRun.textContent = state.auditRunning ? "停止扫描" : "智能补全";
    dom.auditRunButton.textContent = state.auditRunning ? "正在检查…" : "检查档案";
  }

  function findUpdate(profileId, updateId) {
    const profile = profiles().find((entry) => entry.id === profileId);
    const update = profile && profile.updates.find((entry) => entry.id === updateId);
    return profile && update ? { profile, update } : null;
  }

  function closeUpdateDetail() {
    state.activeUpdateDetail = null;
    state.detailError = "";
    dom.updateDetailLayer.hidden = true;
  }

  function updateDetailKey(profileId, updateId) {
    return `${profileId}:${updateId}`;
  }

  function updateRatingLabel(rating) {
    return ({ g: "普通", s: "敏感", q: "较露骨", e: "成人" })[rating] || rating || "未标注";
  }

  function updateTagGroup(label, className, tags) {
    const values = core.unique(tags || []);
    if (!values.length) return "";
    return `
      <section class="update-detail__tag-group update-detail__tag-group--${className}">
        <h3>${core.escapeHtml(label)} <span>${values.length}</span></h3>
        <div class="update-detail__tags">${values.map((tag) => `<span>${core.escapeHtml(tag)}</span>`).join("")}</div>
      </section>`;
  }

  function updateCommentaryMarkup(commentaryInput) {
    const commentary = core.normalizeArtistCommentary(commentaryInput);
    const original = [commentary.originalTitle, commentary.originalDescription].filter(Boolean);
    const translated = [commentary.translatedTitle, commentary.translatedDescription].filter(Boolean);
    if (!original.length && !translated.length) {
      return `<section class="update-detail__commentary is-empty"><h3>作者原文</h3><p>这张作品没有附带作者原文。</p></section>`;
    }
    return `
      <section class="update-detail__commentary">
        <h3>作者原文</h3>
        ${commentary.originalTitle ? `<strong>${core.escapeHtml(commentary.originalTitle)}</strong>` : ""}
        ${commentary.originalDescription ? `<p>${core.escapeHtml(commentary.originalDescription)}</p>` : ""}
        ${translated.length ? `
          <details>
            <summary>查看 Danbooru 翻译</summary>
            ${commentary.translatedTitle ? `<strong>${core.escapeHtml(commentary.translatedTitle)}</strong>` : ""}
            ${commentary.translatedDescription ? `<p>${core.escapeHtml(commentary.translatedDescription)}</p>` : ""}
          </details>` : ""}
      </section>`;
  }

  async function loadCompleteUpdate(updateInput) {
    const update = core.normalizeUpdate(updateInput);
    if (update.detailsLoaded) return update;
    // 新版时间线已经带齐原图、分类标签与文件信息，只需补一次作者原文；
    // 旧档案缺少这些字段时，再读取完整 post，避免无意义地重复拉取大对象。
    const hasFullPost = Boolean(update.imageUrl && update.largeImageUrl && update.fileExt);
    const fetched = hasFullPost
      ? { commentary: await connectors.fetchArtistCommentary(update.externalId), detailsLoaded: true }
      : await connectors.fetchPostDetails(update.externalId);
    return core.normalizeUpdate({
      ...update,
      ...fetched,
      seen: update.seen,
      savedToEagle: update.savedToEagle,
      discoveredAt: update.discoveredAt
    });
  }

  function persistCompleteUpdate(profileId, complete) {
    const profile = storedProfile(profileId);
    if (!profile) return null;
    profile.updates = profile.updates.map((entry) => entry.id === complete.id ? complete : entry);
    storeApi.setProfile(state.store, state.library, profile);
    persistStore("完整作品资料保存失败");
    syncOpenDraftRuntime(profileId);
    return complete;
  }

  function renderUpdateDetail() {
    const current = state.activeUpdateDetail && findUpdate(
      state.activeUpdateDetail.profileId, state.activeUpdateDetail.updateId
    );
    if (!current) return closeUpdateDetail();
    const { profile, update } = current;
    const saved = Boolean(update.savedToEagle);
    const imageUrl = update.imageUrl || update.largeImageUrl || update.previewUrl;
    const loading = state.detailLoadingId === updateDetailKey(profile.id, update.id);
    const dimensions = update.width && update.height ? `${update.width} × ${update.height}` : "尺寸未知";
    const fileInfo = [String(update.fileExt || "").toUpperCase(), harvest.formatBytes(update.fileSize)].filter(Boolean).join(" · ");
    const pid = core.escapeHtml(profile.id);
    const id = core.escapeHtml(update.id);
    dom.updateDetailTitle.textContent = `${profile.displayName || "未命名创作者"} · #${update.externalId}`;
    dom.updateDetailBody.innerHTML = `
      <div class="update-detail__media">
        <div class="update-detail__image">${imageUrl
          ? `<img alt="${core.escapeHtml(profile.displayName || "作品原图")}" src="${core.escapeHtml(imageUrl)}" data-preview-src="${core.escapeHtml(imageUrl)}">`
          : "<span>没有可用图片</span>"}</div>
        <div class="update-detail__image-meta"><span>${core.escapeHtml(dimensions)}</span><span>${core.escapeHtml(fileInfo || "文件信息未知")}</span></div>
      </div>
      <aside class="update-detail__sidebar">
        <div class="update-detail__meta">
          <strong>${core.escapeHtml(profile.displayName || "未命名创作者")}</strong>
          <span>#${core.escapeHtml(update.externalId)} · ${core.escapeHtml(core.formatDate(update.indexedAt))}</span>
          <span>评级 ${core.escapeHtml(updateRatingLabel(update.rating))} · score ${core.escapeHtml(update.score)}</span>
        </div>
        ${loading ? `<div class="update-detail__loading"><span></span>正在读取完整标签与作者原文…</div>` : ""}
        ${state.detailError ? `<div class="update-detail__error">${core.escapeHtml(state.detailError)} <button type="button" data-retry-update-detail>重试</button></div>` : ""}
        ${update.detailsLoaded ? updateCommentaryMarkup(update.commentary) : ""}
        <div class="update-detail__tag-groups">
          ${updateTagGroup("画师", "artist", update.artistTags)}
          ${updateTagGroup("作品", "copyright", update.workTags)}
          ${updateTagGroup("角色", "character", update.characterTags)}
          ${updateTagGroup("内容标签", "general", update.generalTags)}
          ${updateTagGroup("元数据", "meta", update.metaTags)}
        </div>
        <div class="update-detail__actions">
          <button class="button button--primary" type="button" data-save-update="${id}" data-profile-id="${pid}" ${saved || loading ? "disabled" : ""}>${saved ? "已在 Eagle 中" : "保存到 Eagle"}</button>
          <button class="button button--secondary" type="button" data-open-update="${core.escapeHtml(update.pageUrl)}">Danbooru</button>
          ${update.sourceUrl ? `<button class="button button--secondary" type="button" data-open-update="${core.escapeHtml(update.sourceUrl)}">原始来源</button>` : ""}
          <button class="button button--secondary" type="button" data-mark-update="${id}" data-profile-id="${pid}">${update.seen ? "标为未读" : "标为已读"}</button>
          <button class="button button--secondary" type="button" data-profile-id="${pid}" data-edit-profile>查看档案</button>
        </div>
      </aside>`;
    dom.updateDetailLayer.hidden = false;
  }

  async function hydrateUpdateDetail(profileId, updateId) {
    const current = findUpdate(profileId, updateId);
    if (!current || current.update.detailsLoaded) return;
    const key = updateDetailKey(profileId, updateId);
    if (state.detailLoadingId === key) return;
    state.detailLoadingId = key;
    state.detailError = "";
    renderUpdateDetail();
    try {
      const complete = await loadCompleteUpdate(current.update);
      persistCompleteUpdate(profileId, complete);
    } catch (error) {
      state.detailError = error.message || "完整资料读取失败，请稍后重试。";
    } finally {
      if (state.detailLoadingId === key) state.detailLoadingId = "";
      const active = state.activeUpdateDetail;
      if (active && active.profileId === profileId && active.updateId === updateId) renderUpdateDetail();
    }
  }

  async function openUpdateDetail(profileId, updateId) {
    state.activeUpdateDetail = { profileId, updateId };
    state.detailError = "";
    renderUpdateDetail();
    await hydrateUpdateDetail(profileId, updateId);
  }

  function renderAll() {
    renderLibrary();
    renderUpdates();
    renderAudit();
    renderSettings();
  }

  function renderSettings() {
    if (!state.library) return;
    dom.settingsLibraryName.textContent = state.library.name || "当前资源库";
    const prefs = harvestPrefs();
    dom.harvestConcurrency.value = String(prefs.concurrency);
    dom.harvestDelay.value = String(prefs.delayMs);
    renderBackgroundUpdates();
    paintSoundButton();
  }

  function detachHarvest() {
    dismissAvatar();
    publicFaces.clear();
    cancelAudit();
    state.libraryEpoch += 1;
    state.openGroups.clear();
    const previous = state.harvestQueue;
    state.harvestQueue = null;
    previous?.cancel();
    state.harvestDownloaded.clear();
    state.harvestSearchSession += 1;
    state.harvestCursor = null;
    state.harvestSelected.clear();
    setHarvestCandidates([]);
    closeLightbox();
    closeUpdateDetail();
    dom.harvestSearchButton.disabled = false;
    dom.harvestSearchButton.textContent = "查找可采集作品";
    dom.harvestFolder.replaceChildren();
    dom.harvestQueueList.replaceChildren();
    dom.harvestCancelButton.hidden = true;
    renderHarvestQueue();
    renderHarvestCandidates();
    setHarvestStatus("");
    refreshMascot();
  }

  async function loadContext() {
    const generation = state.contextGeneration + 1;
    state.contextGeneration = generation;
    window.clearTimeout(state.backgroundTimer);
    state.backgroundTimer = 0;
    const library = await eagle.library.info();
    if (generation !== state.contextGeneration) return;
    const switched = state.library && storeApi.libraryKey(state.library.path) !== storeApi.libraryKey(library.path);
    if (switched) detachHarvest();
    const folderTree = await eagle.folder.getAll();
    if (generation !== state.contextGeneration) return;
    state.library = library;
    const loaded = storeApi.loadWithStatus(eagle, window.localStorage, library);
    state.store = loaded.store;
    state.folders = core.flattenFolders(folderTree);
    state.folderDepths = core.folderDepths(folderTree);
    cancelAudit();
    state.auditResults = [];
    state.profileCheck = null;
    state.profileCheckRun = null;
    if (state.view === "harvest") {
      renderHarvestFolders();
      renderHarvestPresets();
    }
    dom.libraryName.textContent = state.library.name || "当前资源库";
    // 这里不再顺手写盘。加载本身不产生新数据，
    // 每次 onPluginShow 都覆盖一次档案文件只会平白增加损坏机会。
    renderAll();
    if (loaded.corrupt) {
      showToast("档案文件无法解析，已停止读取以免覆盖。请检查资源库内的 .eagle-artist-library 目录。", true);
    }
    scheduleBackgroundUpdates(generation);
    await autoFocusArtist();
  }

  // Eagle 不允许 inspector 唤起主窗口，所以反过来做：
  // 主窗口一打开就自动定位——优先用 inspector 登记的目标，
  // 否则退回"当前在 Eagle 里选中的那张图属于谁"。
  // 把插件钉在工具栏后，选图 → 点插件 就等于跳转到该画师。
  async function autoFocusArtist() {
    if (state.dirty || !dom.drawerLayer.hidden) return;
    const target = await pendingFocusProfile();
    if (!target || state.lastAutoFocusKey === target.key) return;
    state.lastAutoFocusKey = target.key;
    await openProfile(target.profile);
  }

  async function pendingFocusProfile() {
    const all = profiles();
    if (!all.length) return null;

    // 1) inspector 明确点过"在画师库中查看"
    try {
      const raw = window.localStorage.getItem(FOCUS_KEY);
      if (raw) {
        const request = JSON.parse(raw);
        const fresh = Date.now() - (Number(request.at) || 0) < 5 * 60 * 1000;
        const profile = all.find((entry) => entry.id === request.artistId);
        window.localStorage.removeItem(FOCUS_KEY);
        if (fresh && profile) return { profile, key: `request:${request.at}` };
      }
    } catch (_) {
      // 请求记录损坏时忽略，继续走选中项推断。
    }

    // 2) 退回当前选中的图片所属画师
    try {
      const selected = await eagle.item.getSelected();
      if (selected.length !== 1) return null;
      const profile = core.profileForItem(selected[0], state.folders, all);
      return profile ? { profile, key: `item:${selected[0].id}` } : null;
    } catch (_) {
      return null;
    }
  }

  function setView(view) {
    const nextView = view === "audit" ? "updates" : view;
    if (!["library", "updates", "harvest", "settings"].includes(nextView)) return;
    // 详情从属于待处理页；切页后不能留下一个脱离上下文的浮层。
    if (state.view !== nextView) closeUpdateDetail();
    if (dom.content) state.viewScroll[state.view] = dom.content.scrollTop;
    state.view = nextView;
    dom.libraryView.hidden = nextView !== "library";
    dom.updatesView.hidden = nextView !== "updates";
    dom.harvestView.hidden = nextView !== "harvest";
    dom.settingsView.hidden = nextView !== "settings";
    document.querySelectorAll("[data-view]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.view === nextView);
    });
    document.body.dataset.activeView = nextView;
    if (nextView === "updates") {
      renderUpdates();
      renderAudit();
    }
    if (nextView === "harvest") {
      renderHarvestPresets();
      renderHarvestFolders();
      const prefs = harvestPrefs();
      dom.harvestConcurrency.value = String(prefs.concurrency);
      dom.harvestDelay.value = String(prefs.delayMs);
      renderHarvestCandidates();
      renderHarvestQueue();
    }
    if (nextView === "settings") renderSettings();
    if (dom.content) {
      const targetScroll = state.viewScroll[nextView] || 0;
      requestAnimationFrame(() => { dom.content.scrollTop = targetScroll; });
    }
  }

  function cloneProfile(profile) {
    return core.createProfile(JSON.parse(JSON.stringify(profile)));
  }

  function cloneCardTheme(theme) {
    return core.normalizeCardTheme(JSON.parse(JSON.stringify(theme || {})));
  }

  async function confirmDiscard() {
    if (!state.dirty) return true;
    return window.confirm("当前档案有未保存修改。确定放弃这些修改吗？");
  }

  async function openProfile(profile) {
    if (!(await confirmDiscard())) return;
    state.draftEpoch = state.libraryEpoch;
    state.activeProfile = core.createProfile(profile);
    state.draft = cloneProfile(state.activeProfile);
    state.themeDraft = cloneCardTheme(storeApi.getCardTheme(state.store, state.library.path));
    state.cardEditorMode = "background";
    state.cardEditorOpen = false;
    state.gradientStopIndex = 0;
    state.profileCheck = null;
    state.profileCheckRun = null;
    renderLibrary();
    const opening = state.draft;
    const folder = await resolveFolder(opening.primaryFolderId);
    if (opening !== state.draft || state.draftEpoch !== state.libraryEpoch) return;
    state.activeFolder = folder;
    state.danbooruCandidates = [];
    state.dirty = false;
    // 这三个是"暂存输入框"，不属于任何画师的档案数据。
    // 不清空的话，切换画师时会残留上一位的输入。
    resetScratchInputs();
    renderDrawer();
    dom.drawerLayer.hidden = false;
    dom.drawerLayer.classList.remove("is-closing");
    dom.drawerLayer.classList.add("is-opening");
    requestAnimationFrame(() => requestAnimationFrame(() => dom.drawerLayer.classList.remove("is-opening")));
    loadCardPreviews([state.draft]);
    dom.profileForm.scrollTop = 0;
    dom.closeDrawerButton.focus({ preventScroll: true });
    offerAvatar();
  }

  // 别名输入、Danbooru 查询、X 链接三个框只是临时输入区，
  // 内容未提交前不属于任何档案，切换画师时必须清空。
  function resetScratchInputs() {
    dom.aliasInput.value = "";
    dom.danbooruQuery.value = "";
    dom.xProfileUrl.value = "";
    dom.danbooruResults.innerHTML = "";
    dom.danbooruResults.hidden = true;
  }

  async function openProfileById(profileId) {
    const profile = profiles().find((entry) => entry.id === profileId);
    if (profile) await openProfile(profile);
  }

  // 卡片主体只承担一个高频动作：跳到画师文件夹，并把 Eagle 主窗口前置。
  // eagle.app.show() 需要 Eagle 4.0 build18+；旧版仍可完成文件夹跳转。
  async function openProfileFolder(profileId) {
    const profile = profiles().find((entry) => entry.id === profileId);
    if (!profile) return;
    const folder = await resolveFolder(profile.primaryFolderId);
    if (!folder) {
      showToast("这位画师还没有关联可用的 Eagle 文件夹。", true);
      return;
    }
    try {
      await folder.open();
    } catch (error) {
      showToast(error.message || "无法在 Eagle 中打开该文件夹。", true);
      return;
    }
    try {
      if (eagle.app && typeof eagle.app.show === "function") {
        await eagle.app.show();
      }
    } catch (_) {
      // 文件夹已经成功打开；前置失败不应把整个动作误报为失败。
    }
  }

  // ---- 作品采集 ----
  // 独立板块：检索式不限于画师标签，画师只是快捷填充方式之一。

  const HARVEST_PREFS_KEY = "eagle-artist-library-harvest-prefs";

  // 远程缩略图有两条可能被挡住的路：Eagle 插件窗口的 CSP，或站点的 Referer 策略。
  // API 请求走 Node 的 https 模块所以不受影响，但 <img> 走渲染进程网络栈。
  // 因此先直连，失败再用 Node 抓下来转成 data URL —— 缩略图只有几 KB，代价可以接受。
  const previewDataUrls = new Map();

  // 回落抓取必须限流。收件箱一屏就可能有上百条，若每条各发一个请求，
  // 等于瞬间把上百个连接打向 CDN —— 轻则被限流，重则整片都拿不到。
  const RECOVER_CONCURRENCY = 4;
  let recoverActive = 0;
  const recoverQueue = [];

  function pumpRecoverQueue() {
    while (recoverActive < RECOVER_CONCURRENCY && recoverQueue.length) {
      const job = recoverQueue.shift();
      recoverActive += 1;
      job().then(() => {
        recoverActive -= 1;
        pumpRecoverQueue();
      });
    }
  }

  function fetchImageAsDataUrl(url) {
    if (previewDataUrls.has(url)) return Promise.resolve(previewDataUrls.get(url));
    if (typeof require !== "function") return Promise.resolve("");
    return new Promise((settle) => {
      recoverQueue.push(() => rawFetchImageAsDataUrl(url).then(settle));
      pumpRecoverQueue();
    });
  }

  function rawFetchImageAsDataUrl(url, avatarOnly = false) {
    return new Promise((resolve) => {
      try {
        const https = require("https");
        const request = https.get(url, { headers: { "User-Agent": "EagleArtistLibrary/0.4" } }, (response) => {
          if (Number(response.statusCode) !== 200) {
            response.resume();
            resolve("");
            return;
          }
          const chunks = [];
          let bytes = 0;
          if (avatarOnly && !/^image\/(jpeg|png|webp|gif|avif)\b/i.test(response.headers["content-type"] || "")) {
            response.destroy();
            return resolve("");
          }
          response.on("error", () => resolve(""));
          response.on("data", chunk => {
            bytes += chunk.length;
            if (avatarOnly && bytes > 5 * 1024 * 1024) {
              response.destroy();
              return resolve("");
            }
            chunks.push(chunk);
          });
          response.on("end", () => {
            const type = response.headers["content-type"] || "image/jpeg";
            const dataUrl = `data:${type};base64,${Buffer.concat(chunks).toString("base64")}`;
            if (!avatarOnly) previewDataUrls.set(url, dataUrl);
            resolve(dataUrl);
          });
        });
        request.setTimeout(15000, () => request.destroy());
        request.on("error", () => resolve(""));
      } catch (_) {
        resolve("");
      }
    });
  }

  // 直连失败时由这里接管：换成 data URL，仍失败才显示占位。
  async function recoverPreviewImage(image) {
    const source = image.dataset.previewSrc;
    if (!source || image.dataset.previewRecovered === "1") {
      image.closest(".harvest-card__thumb, .harvest-detail__image, .artist-card__preview, .update-card__image, .update-detail__image")?.classList.add("is-broken");
      return;
    }
    image.dataset.previewRecovered = "1";
    const dataUrl = await fetchImageAsDataUrl(source);
    if (dataUrl) image.src = dataUrl;
    else image.closest(".harvest-card__thumb, .harvest-detail__image, .update-card__image, .update-detail__image")?.classList.add("is-broken");
  }

  function harvestPrefs() {
    try {
      const raw = window.localStorage.getItem(HARVEST_PREFS_KEY);
      const value = raw ? JSON.parse(raw) : {};
      return {
        concurrency: Math.min(Math.max(Number(value.concurrency) || 1, 1), 5),
        // 没存过时 Number(undefined) 是 NaN 而不是 null：必须用 isFinite 判断，
        // 否则间隔变成 NaN，下载之间完全不等待。
        delayMs: Math.max(Number.isFinite(Number(value.delayMs)) && value.delayMs != null ? Number(value.delayMs) : 500, 0)
      };
    } catch (_) {
      return { concurrency: 1, delayMs: 500 };
    }
  }

  function saveHarvestPrefs(prefs) {
    try {
      window.localStorage.setItem(HARVEST_PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {
      // 偏好写不进去不影响采集本身。
    }
  }

  function setHarvestStatus(message, isError) {
    dom.harvestStatus.textContent = message || "";
    dom.harvestStatus.hidden = !message;
    dom.harvestStatus.classList.toggle("is-error", Boolean(isError));
  }

  // 标签有两个来源：正式绑定的 Danbooru 身份，以及「其他主页」里
  // danbooru.donmai.us/posts?tags=xxx 这类链接。后者在用户库里很常见。
  function danbooruTagForProfile(profile) {
    const identity = core.identityForPlatform(profile, "danbooru");
    if (identity && identity.canonicalName) return identity.canonicalName;
    return (profile.identities || [])
      .map((entry) => core.danbooruTagFromUrl(entry.profileUrl))
      .find(Boolean) || "";
  }

  // 列出全部画师，而不是只列已绑定 Danbooru 的那几位 ——
  // 没绑定的也能用它切下载目标，只是检索式要自己填，分组讲明白即可。
  function renderHarvestPresets() {
    const all = profiles();
    const ready = all.filter((profile) => danbooruTagForProfile(profile));
    const pending = all.filter((profile) => !danbooruTagForProfile(profile));
    const option = (profile) =>
      `<option value="${core.escapeHtml(profile.id)}">${core.escapeHtml(profile.displayName || "未命名")}</option>`;
    dom.harvestArtistPreset.innerHTML = [
      '<option value="">手动输入</option>',
      ready.length
        ? `<optgroup label="已有 Danbooru 标签（${ready.length}）">${ready.map(option).join("")}</optgroup>`
        : "",
      pending.length
        ? `<optgroup label="未绑定 Danbooru · 检索式需手填（${pending.length}）">${pending.map(option).join("")}</optgroup>`
        : ""
    ].join("");
  }

  function renderHarvestFolders() {
    const current = dom.harvestFolder.value;
    dom.harvestFolder.innerHTML = state.folders.map((folder) => {
      const depth = state.folderDepths.get(folder.id) || 0;
      return `<option value="${core.escapeHtml(folder.id)}">${"　".repeat(depth)}${core.escapeHtml(folder.name)}</option>`;
    }).join("");
    if (current) dom.harvestFolder.value = current;
  }

  function currentHarvestFilters() {
    const rating = dom.harvestRating.value;
    return {
      minScore: Number(dom.harvestMinScore.value) || 0,
      ratings: rating ? [rating] : [],
      excludeTags: core.cleanText(dom.harvestExclude.value)
        .split(/[,，\s]+/)
        .filter(Boolean)
    };
  }

  // 判重口径：Eagle 目标文件夹里已有的（Grabber 命名或本插件写入的 website）
  // + 本插件此前下载过的。两者都要，否则重复下载。
  async function knownIdsForFolder(folderId) {
    const known = new Set(state.harvestDownloaded);
    if (!folderId) return known;
    try {
      const items = await eagle.item.get({ folders: [folderId], limit: 1000 });
      for (const id of harvest.knownPostIds(items)) known.add(id);
    } catch (_) {
      // 读不到就只依赖本地记录，宁可多下也不要漏报。
    }
    return known;
  }

  // 检索是持续的，不是一次性的：游标留在 state 里，滚到底就接着往下拉。
  function resetHarvestCursor(query, known, batchSize, sessionId) {
    state.harvestCursor = {
      query, known, batchSize,
      sessionId,
      beforeId: "",
      scanned: 0,
      exhausted: false,
      loading: false
    };
  }

  async function searchHarvestCandidates() {
    const query = harvest.buildTagQuery(dom.harvestQuery.value, currentHarvestFilters());
    if (!core.cleanText(dom.harvestQuery.value)) {
      dom.harvestQuery.focus();
      setHarvestStatus("请先填写检索式。", true);
      return;
    }
    const batchSize = Math.min(Math.max(Number(dom.harvestLimit.value) || 40, 1), 200);
    dom.harvestSearchButton.disabled = true;
    dom.harvestSearchButton.textContent = "查找中…";
    setHarvestStatus(`正在按「${query}」检索…`);
    const sessionId = state.harvestSearchSession + 1;
    state.harvestSearchSession = sessionId;
    // 新检索开始就立即清掉上一轮画面。此前空列表只隐藏外框却没有清空 grid，
    // 新结果再 append 时，旧卡片便会和新卡片混在一起。
    state.harvestSelected = new Set();
    setHarvestCandidates([]);
    renderHarvestCandidates();
    try {
      const known = await knownIdsForFolder(dom.harvestFolder.value);
      // knownIdsForFolder 也可能较慢；期间若又发起了检索，这一轮直接作废。
      if (sessionId !== state.harvestSearchSession) return;
      resetHarvestCursor(query, known, batchSize, sessionId);
      await loadMoreHarvest();
    } catch (error) {
      if (sessionId === state.harvestSearchSession) {
        setHarvestStatus(error.message || "检索失败。", true);
      }
    } finally {
      if (sessionId === state.harvestSearchSession) {
        dom.harvestSearchButton.disabled = false;
        dom.harvestSearchButton.textContent = "查找可采集作品";
      }
    }
  }

  // 追加一批。**只 append 新卡片**，不重建已有 DOM ——
  // 否则每加载一批，前面所有图片都会重新请求一次。
  async function loadMoreHarvest() {
    const cursor = state.harvestCursor;
    if (!cursor || cursor.loading || cursor.exhausted) return;
    cursor.loading = true;
    dom.harvestSentinel.hidden = false;
    try {
      const fresh = [];
      // Danbooru 一页里可能整页都已入库，那样追加 0 条、滚动不会再触发，
      // 就卡住了。所以这里循环到至少捞出一条，或确认真的没有更多。
      while (!fresh.length && !cursor.exhausted) {
        const page = await connectors.fetchArtistPosts(cursor.query, {
          limit: Math.min(200, cursor.batchSize),
          beforeId: cursor.beforeId
        });
        // 旧请求可能晚于新检索返回。只要游标不再是当前会话，就丢弃响应，
        // 绝不能把旧词条的结果追加到新词条下面。
        if (state.harvestCursor !== cursor || cursor.sessionId !== state.harvestSearchSession) return;
        if (!page.length) { cursor.exhausted = true; break; }
        cursor.scanned += page.length;
        cursor.beforeId = page[page.length - 1].id;
        const picked = harvest.selectNewCandidates(page, cursor.known);
        for (const entry of picked) cursor.known.add(entry.id);
        fresh.push(...picked);
        if (page.length < Math.min(200, cursor.batchSize)) cursor.exhausted = true;
      }
      if (fresh.length) appendHarvestCandidates(fresh);
      const total = state.harvestCandidates.length;
      const skipped = cursor.scanned - total;
      setHarvestStatus(total
        ? `已扫描 ${cursor.scanned} 条，其中 ${skipped} 条已在库中，列出 ${total} 条`
          + (cursor.exhausted ? "。已到底。" : "，继续下滑加载更多。")
        : `扫描 ${cursor.scanned} 条，全部已在库中，没有需要采集的作品。`);
    } catch (error) {
      if (state.harvestCursor !== cursor || cursor.sessionId !== state.harvestSearchSession) return;
      setHarvestStatus(error.message || "加载更多失败。", true);
      cursor.exhausted = true;
    } finally {
      cursor.loading = false;
      if (state.harvestCursor === cursor) {
        dom.harvestSentinel.hidden = cursor.exhausted;
      }
    }
  }

  function toggleHarvestPick(id) {
    if (state.harvestSelected.has(id)) state.harvestSelected.delete(id);
    else state.harvestSelected.add(id);
    paintHarvestSelection();
  }

  // 只更新统计与勾选态。**不要**在这里重建 grid ——
  // 重建 innerHTML 会让每个 <img> 重新发起请求，表现为"点一下所有预览图闪一遍"。
  function paintHarvestSelection() {
    const list = state.harvestCandidates;
    if (!list.length) return;
    const chosen = list.filter((entry) => state.harvestSelected.has(entry.id));
    const summary = harvest.summarize(chosen);
    dom.harvestCandidateMeta.textContent = summary.count
      ? `已选 ${summary.count} / ${list.length} 件` + (summary.totalBytes ? " · 约 " + harvest.formatBytes(summary.totalBytes) : "")
      : `${list.length} 件 · 点击图片预览`;
    dom.harvestToggleAll.textContent = chosen.length === list.length ? "取消全选" : "全选";
    dom.harvestDownloadButton.disabled = chosen.length === 0;
    dom.harvestDownloadButton.textContent = chosen.length ? `下载选中 ${chosen.length} 条` : "下载选中";
    dom.harvestGrid.querySelectorAll("[data-candidate-id]").forEach((box) => {
      const picked = state.harvestSelected.has(box.dataset.candidateId);
      box.checked = picked;
      box.closest(".harvest-card").classList.toggle("is-checked", picked);
    });
  }

  // 缩略图大小与裁切方式是纯显示偏好，存 localStorage，不进档案文件。
  const HARVEST_VIEW_KEY = "artistProfile.harvestView";

  function harvestView() {
    try {
      const saved = JSON.parse(localStorage.getItem(HARVEST_VIEW_KEY) || "{}");
      return {
        size: Math.min(360, Math.max(110, Number(saved.size) || 150)),
        contain: Boolean(saved.contain),
        masonry: Boolean(saved.masonry),
        quality: saved.quality === "sample" ? "sample" : "preview"
      };
    } catch (_) {
      return { size: 150, contain: false, masonry: false, quality: "preview" };
    }
  }

  function applyHarvestView(view) {
    dom.harvestGrid.style.setProperty("--harvest-size", `${view.size}px`);
    dom.harvestGrid.classList.toggle("is-contain", view.contain);
    dom.harvestGrid.classList.toggle("is-masonry", view.masonry);
    dom.harvestZoom.value = String(view.size);
    dom.harvestFitToggle.textContent = view.contain ? "裁切填满" : "完整显示";
    dom.harvestFitToggle.hidden = view.masonry; // 瀑布流按原始比例排，裁切开关无意义
    dom.harvestLayoutToggle.textContent = view.masonry ? "等高网格" : "瀑布流";
    dom.harvestQuality.value = view.quality;
    try {
      localStorage.setItem(HARVEST_VIEW_KEY, JSON.stringify(view));
    } catch (_) { /* 配额满时忽略：显示偏好丢了不影响功能 */ }
    // 只有画质换了才必须重建 —— 图片地址变了，没法靠改样式生效。
    // 尺寸 / 布局 / 裁切都是纯 CSS，不能碰 DOM，否则图片会重新加载一遍。
    if (state.harvestRenderedQuality && state.harvestRenderedQuality !== view.quality) {
      state.harvestRenderedVersion = -1;
      renderHarvestCandidates();
    }
    state.harvestRenderedQuality = view.quality;
  }

  // 标准画质用 150px 的 preview，高清直接用 850px 的 sample。
  // 选高清时缩略图与大图同源，点开大图可直接命中浏览器缓存。
  function harvestThumbSrc(entry) {
    const view = harvestView();
    if (view.quality === "sample") return entry.sampleUrl || entry.previewUrl || "";
    return entry.previewUrl || entry.sampleUrl || "";
  }

  // 候选集换了才 +1。渲染函数据此判断能否跳过重建 ——
  // 切走再切回来时 DOM 还在，重建只会让所有 <img> 重新发一遍请求。
  function setHarvestCandidates(list) {
    state.harvestCandidates = list;
    state.harvestDataVersion += 1;
  }

  function renderHarvestCandidates() {
    const list = state.harvestCandidates;
    dom.harvestCandidates.hidden = list.length === 0;
    dom.harvestEmpty.hidden = list.length > 0 || !dom.harvestQueueSection.hidden;
    if (!list.length) {
      dom.harvestGrid.replaceChildren();
      state.harvestRenderedVersion = state.harvestDataVersion;
      dom.harvestCandidateMeta.textContent = "已选 0 / 0 条";
      dom.harvestToggleAll.textContent = "全选";
      dom.harvestDownloadButton.disabled = true;
      dom.harvestDownloadButton.textContent = "下载选中";
      return;
    }
    if (state.harvestRenderedVersion === state.harvestDataVersion) {
      paintHarvestSelection();
      return;
    }
    state.harvestRenderedVersion = state.harvestDataVersion;
    dom.harvestGrid.innerHTML = list.map(harvestCardMarkup).join("");
    paintHarvestSelection();
  }

  // 追加不动已有节点，因此前面已加载的图片不会重新请求。
  // 版本号同步推进，避免之后的 renderHarvestCandidates 误判为"数据变了"再全量重建。
  function appendHarvestCandidates(fresh) {
    state.harvestCandidates = state.harvestCandidates.concat(fresh);
    state.harvestDataVersion += 1;
    state.harvestRenderedVersion = state.harvestDataVersion;
    dom.harvestCandidates.hidden = false;
    dom.harvestEmpty.hidden = true;
    dom.harvestGrid.insertAdjacentHTML("beforeend", fresh.map(harvestCardMarkup).join(""));
    paintHarvestSelection();
  }

  // 点图 = 看大图（图片浏览的通行直觉），勾选交给左上角复选框和信息区。
  // 因此卡片不能再是 <label> —— 那会让整卡任意点击都变成切换勾选。
  function harvestCardMarkup(entry) {
    const id = core.escapeHtml(entry.id);
    const picked = state.harvestSelected.has(entry.id);
    const src = harvestThumbSrc(entry);
    return `
      <div class="harvest-card${picked ? " is-checked" : ""}">
        <input class="harvest-card__check" type="checkbox" data-candidate-id="${id}"
          ${picked ? "checked" : ""} aria-label="选中 #${id}">
        <button class="harvest-card__thumb" type="button" data-zoom-id="${id}"
          aria-label="查看 #${id} 大图"${
          // 瀑布流靠 Danbooru 给的真实宽高比撑开，不必等图片加载后再量。
          entry.width && entry.height ? ` style="--ratio:${entry.width}/${entry.height}"` : ""}>
          ${src
            ? `<img alt="" loading="lazy" referrerpolicy="no-referrer"
                 src="${core.escapeHtml(src)}" data-preview-src="${core.escapeHtml(src)}">`
            : ""}
          <span class="harvest-card__zoom" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4 4M11 8.5v5M8.5 11h5"/></svg>
          </span>
        </button>
        <button class="harvest-card__save" type="button" data-save-id="${id}"
          title="立即保存这一张到 Eagle" aria-label="保存 #${id}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10"/><path d="m8 11 4 4 4-4"/><path d="M5 18h14"/></svg>
        </button>
        <button class="harvest-card__meta" type="button" data-pick-id="${id}" title="点击切换选中">
          <strong>#${id}</strong>
          <span>${entry.width}×${entry.height} · ${core.escapeHtml(harvest.formatBytes(entry.fileSize) || entry.ext)}</span>
          <span>★ ${entry.score} · ${core.escapeHtml(entry.rating || "-")}</span>
        </button>
      </div>`;
  }

  // ---- 网络自检 ----

  const DIAGNOSIS_LEVEL_TEXT = {
    ok: "正常", slow: "偏慢", warn: "异常", fail: "失败", skip: "已跳过"
  };

  async function runHarvestDiagnosis() {
    dom.harvestDiagnosis.hidden = false;
    dom.harvestDiagnoseButton.disabled = true;
    dom.harvestDiagnoseButton.textContent = "检测中…";
    dom.harvestDiagnosisList.innerHTML = `<li class="diagnosis__row"><span class="diagnosis__label">正在检测…</span></li>`;
    dom.harvestDiagnosisSummary.textContent = "";
    try {
      const report = await connectors.diagnose();
      dom.harvestDiagnosisList.innerHTML = report.steps.map((step) => `
        <li class="diagnosis__row is-${core.escapeHtml(step.level)}">
          <span class="diagnosis__dot" aria-hidden="true"></span>
          <span class="diagnosis__label">${core.escapeHtml(step.label)}</span>
          <span class="diagnosis__verdict">${core.escapeHtml(DIAGNOSIS_LEVEL_TEXT[step.level] || step.level)}${
            step.ms != null ? ` · ${step.ms}ms` : ""}</span>
          ${step.message ? `<span class="diagnosis__detail">${core.escapeHtml(step.message)}</span>` : ""}
        </li>`).join("");
      dom.harvestDiagnosisSummary.textContent = report.summary;
    } catch (error) {
      dom.harvestDiagnosisList.innerHTML = "";
      dom.harvestDiagnosisSummary.textContent = `自检本身失败了：${error.message || error}`;
    } finally {
      dom.harvestDiagnoseButton.disabled = false;
      dom.harvestDiagnoseButton.textContent = "网络自检";
    }
  }

  // ---- 候选大图 ----

  function openLightbox(id) {
    const index = state.harvestCandidates.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    state.lightboxIndex = index;
    state.harvestDetailError = "";
    paintLightbox();
    dom.harvestLightbox.hidden = false;
    hydrateHarvestDetail(id);
  }

  function closeLightbox() {
    dom.harvestLightbox.hidden = true;
    state.harvestDetailError = "";
    // 清掉 src，免得关闭后大图还在后台占带宽
    dom.lightboxImage.removeAttribute("src");
  }

  function moveLightbox(step) {
    const count = state.harvestCandidates.length;
    if (!count) return;
    state.lightboxIndex = (state.lightboxIndex + step + count) % count;
    state.harvestDetailError = "";
    paintLightbox();
    hydrateHarvestDetail(state.harvestCandidates[state.lightboxIndex].id);
  }

  async function hydrateHarvestDetail(id) {
    const entry = state.harvestCandidates.find((candidate) => candidate.id === id);
    if (!entry || entry.detailsLoaded || state.harvestDetailLoadingId === id) return;
    state.harvestDetailLoadingId = id;
    state.harvestDetailError = "";
    paintLightbox();
    try {
      const commentary = await connectors.fetchArtistCommentary(id);
      // 请求返回前用户可能翻页、保存，甚至移除了这张候选图。按 id 回填，
      // 不能沿用请求发出时的数组下标，否则会把详情写到另一张图上。
      const currentIndex = state.harvestCandidates.findIndex((candidate) => candidate.id === id);
      if (currentIndex >= 0) {
        state.harvestCandidates[currentIndex] = harvest.withArtistCommentary(
          state.harvestCandidates[currentIndex],
          commentary
        );
      }
    } catch (error) {
      const current = state.harvestCandidates[state.lightboxIndex];
      if (current && current.id === id) {
        state.harvestDetailError = error.message || "作者原文读取失败，请稍后重试。";
      }
    } finally {
      if (state.harvestDetailLoadingId === id) state.harvestDetailLoadingId = "";
      const current = state.harvestCandidates[state.lightboxIndex];
      if (current && current.id === id && !dom.harvestLightbox.hidden) paintLightbox();
    }
  }

  function paintLightbox() {
    const entry = state.harvestCandidates[state.lightboxIndex];
    if (!entry) return closeLightbox();
    // 大图和缩略图走同一套失败自愈：直连拿不到就回落 Node 抓取转 data URL。
    // 少了这一步，插件窗口拦掉远程图片时大图就是一片空白。
    const source = entry.downloadUrl || entry.sampleUrl || entry.previewUrl || "";
    dom.lightboxImage.closest(".harvest-detail__image")?.classList.remove("is-broken");
    delete dom.lightboxImage.dataset.previewRecovered;
    dom.lightboxImage.dataset.previewSrc = source;
    dom.lightboxImage.src = source;
    const artist = (entry.artistTags && entry.artistTags[0]) || "Danbooru";
    const loading = state.harvestDetailLoadingId === entry.id;
    dom.lightboxTitle.textContent = `${artist} · #${entry.id}`;
    dom.lightboxDetail.textContent =
      `${entry.width}×${entry.height} · ${harvest.formatBytes(entry.fileSize) || entry.ext}`
      + ` · score ${entry.score} · ${updateRatingLabel(entry.rating)}`;
    dom.lightboxPosition.textContent = `${state.lightboxIndex + 1} / ${state.harvestCandidates.length}`;
    dom.harvestDetailSidebar.innerHTML = `
      <div class="update-detail__meta">
        <strong>${core.escapeHtml(artist)}</strong>
        <span>#${core.escapeHtml(entry.id)} · ${core.escapeHtml(core.formatDate(entry.createdAt))}</span>
        <span>评级 ${core.escapeHtml(updateRatingLabel(entry.rating))} · score ${core.escapeHtml(entry.score)}</span>
      </div>
      ${loading ? `<div class="update-detail__loading"><span></span>正在读取作者原文…</div>` : ""}
      ${state.harvestDetailError ? `<div class="update-detail__error">${core.escapeHtml(state.harvestDetailError)} <button type="button" data-retry-harvest-detail>重试</button></div>` : ""}
      ${entry.detailsLoaded ? updateCommentaryMarkup(entry.commentary) : ""}
      <div class="update-detail__tag-groups">
        ${updateTagGroup("画师", "artist", entry.artistTags)}
        ${updateTagGroup("作品", "copyright", entry.workTags)}
        ${updateTagGroup("角色", "character", entry.characterTags)}
        ${updateTagGroup("内容标签", "general", entry.generalTags)}
        ${updateTagGroup("元数据", "meta", entry.metaTags)}
      </div>`;
    dom.lightboxSource.hidden = !entry.sourceUrl;
    preloadAround(state.lightboxIndex);
    const picked = state.harvestSelected.has(entry.id);
    // 主按钮是保存到 Eagle，勾选只是批量下载的辅助，不跟它抢视觉权重。
    dom.lightboxPick.textContent = picked ? "取消选中" : "选中";
    dom.lightboxPick.classList.toggle("is-on", picked);
  }

  // 预热相邻大图。持有 Image 引用直到 onload，否则实例可能在
  // 请求完成前被回收，预加载就白做了。命中的是浏览器 HTTP 缓存，
  // 真正翻页时 <img src> 直接出图，没有等待。
  const preloaded = new Set();
  function preloadAround(index) {
    const list = state.harvestCandidates;
    if (!list.length) return;
    for (const step of [1, -1, 2]) {
      const entry = list[(index + step + list.length) % list.length];
      const url = entry && (entry.sampleUrl || entry.previewUrl);
      if (!url || preloaded.has(url)) continue;
      preloaded.add(url);
      const image = new Image();
      image.referrerPolicy = "no-referrer";
      const release = () => { image.onload = image.onerror = null; };
      image.onload = release;
      // 失败就从集合里摘掉，留给下次重试；这里不做 data URL 回落，
      // 预加载失败只是少一点提速，正式打开时仍会走自愈逻辑。
      image.onerror = () => { preloaded.delete(url); release(); };
      image.src = url;
    }
  }

  function toggleLightboxPick() {
    const entry = state.harvestCandidates[state.lightboxIndex];
    if (!entry) return;
    if (state.harvestSelected.has(entry.id)) state.harvestSelected.delete(entry.id);
    else state.harvestSelected.add(entry.id);
    paintHarvestSelection();
    paintLightbox();
  }

  function ensureHarvestQueue() {
    if (state.harvestQueue) return state.harvestQueue;
    const prefs = harvestPrefs();
    let failuresAtStart = null;
    let savedInBatch = false;
    const libraryKey = storeApi.libraryKey(state.library.path);
    const queue = harvest.createDownloadQueue({
      concurrency: prefs.concurrency,
      delayMs: prefs.delayMs,
      download: async (candidate, folderId) => {
        // 候选列表只携带 post 数据；真正保存前补作者原文，确保 Eagle 注释完整。
        const complete = candidate.detailsLoaded
          ? candidate
          : harvest.withArtistCommentary(candidate, await connectors.fetchArtistCommentary(candidate.id));
        const current = await eagle.library.info();
        if (queue !== state.harvestQueue || !folderId || storeApi.libraryKey(current.path) !== libraryKey) {
          throw new Error("采集目标已失效，已停止写入。");
        }
        const payload = harvest.buildEaglePayload(complete, folderId);
        await eagle.item.addFromURL(payload.url, {
          name: payload.name,
          website: payload.website,
          annotation: payload.annotation,
          folders: payload.folders,
          tags: payload.tags
        });
        if (queue !== state.harvestQueue) return;
        state.harvestDownloaded.add(candidate.id);
        savedInBatch = true;
      },
      onChange(view) {
        if (queue !== state.harvestQueue) return;
        renderHarvestQueue(view);
        // 只响应批次的开始与结束；清理历史记录、重复快照都不触发庆祝。
        if (view.active && failuresAtStart === null) {
          failuresAtStart = view.counts.failed;
          refreshMascot();
        } else if (!view.active && failuresAtStart !== null) {
          if (view.counts.failed > failuresAtStart) flashMascot("oops");
          else if (savedInBatch) flashMascot("stored");
          else refreshMascot();
          failuresAtStart = null;
          savedInBatch = false;
        }
      }
    });
    state.harvestQueue = queue;
    return queue;
  }

  function renderHarvestQueue(snapshot) {
    const view = snapshot || (state.harvestQueue ? state.harvestQueue.snapshot() : null);
    if (!view || !view.total) {
      dom.harvestQueueSection.hidden = true;
      dom.jumpQueue.hidden = true;
      dom.harvestQueueList.replaceChildren();
      dom.queueFilter.value = "all";
      dom.harvestEmpty.hidden = state.harvestCandidates.length > 0;
      dom.navQueueCount.textContent = "0";
      return;
    }
    dom.harvestQueueSection.hidden = false;
    dom.harvestEmpty.hidden = true;
    const { counts } = view;
    const pending = counts.pending + counts.running;
    dom.navQueueCount.textContent = String(pending);
    dom.jumpQueue.hidden = false;
    dom.jumpQueue.textContent = pending ? `队列 · ${pending} ↑` : counts.failed ? `${counts.failed} 失败 ↑` : "查看队列 ↑";
    const finished = counts.done + counts.failed + counts.canceled;
    dom.harvestQueueMeta.textContent = [
      `已入库 ${counts.done} / ${view.total}`, counts.running && `${counts.running} 下载中`,
      counts.pending && `${counts.pending} 等待`, counts.failed && `${counts.failed} 失败`,
      counts.canceled && `${counts.canceled} 取消`
    ].filter(Boolean).join("　");
    dom.queueProgress.style.transform = `scaleX(${Math.max(.001, finished / view.total)})`;
    dom.queueProgress.style.opacity = finished ? "1" : "0";
    dom.queueProgress.parentElement.setAttribute("aria-valuemax", String(view.total));
    dom.queueProgress.parentElement.setAttribute("aria-valuenow", String(finished));
    dom.harvestQueueSection.classList.toggle("has-failures", Boolean(counts.failed || counts.canceled));
    dom.harvestCancelButton.hidden = !view.active;
    dom.harvestRetryButton.hidden = view.active || !(counts.failed + counts.canceled);
    dom.harvestClearButton.hidden = !counts.done;
    const labels = { pending: "等待", running: "下载中", done: "已入库", failed: "失败", canceled: "已取消" };
    const rows = new Map(Array.from(dom.harvestQueueList.children, row => [row.dataset.job, row]));
    const filter = dom.queueFilter.value;
    let shown = 0;
    for (const { candidate, folderId, status, error } of view.entries) {
      const key = String(candidate.id);
      let row = rows.get(key);
      if (!row) {
        row = document.createElement("div");
        row.dataset.job = key;
        const src = candidate.previewUrl || candidate.sampleUrl;
        row.innerHTML = `<div class="job-art">${src ? `<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${core.escapeHtml(src)}">` : "↓"}</div>
          <div class="job-copy"><strong class="harvest-queue__name"></strong>
          <small>#${core.escapeHtml(key)}　→　${core.escapeHtml(folderById(folderId)?.name || folderId || "Eagle")}</small>
          <span class="harvest-queue__error"></span></div><span class="harvest-queue__state"></span>`;
        row.querySelector("strong").textContent = candidate.fileName;
        row.title = candidate.fileName;
        dom.harvestQueueList.append(row);
      }
      rows.delete(key);
      if (row.dataset.status !== status) {
        row.dataset.status = status;
        row.className = "harvest-queue__row is-" + status;
        row.querySelector(".harvest-queue__state").textContent = labels[status];
        row.querySelector(".harvest-queue__error").textContent = error || "";
      }
      const category = status === "done" ? "done" : ["pending", "running"].includes(status) ? "active" : "failed";
      row.hidden = filter !== "all" && category !== filter;
      if (!row.hidden) shown++;
    }
    for (const stale of rows.values()) stale.remove();
    dom.queueNoMatch.hidden = shown > 0;
  }

  // 单张与批量走同一条路径，区别只在传进来几条。
  async function enqueueHarvest(entries) {
    if (!entries.length) return;
    const folderId = dom.harvestFolder.value;
    if (!folderId) {
      setHarvestStatus("请先选择下载到哪个文件夹。", true);
      return;
    }
    const queue = ensureHarvestQueue();
    queue.configure(harvestPrefs());
    queue.add(entries, folderId);

    // 已入队的从列表移除，避免重复提交。这里**只摘掉对应的 DOM 节点**，
    // 不重建整个网格 —— 重建会让剩余所有缩略图重新加载一遍。
    const gone = new Set(entries.map((entry) => entry.id));
    state.harvestCandidates = state.harvestCandidates.filter((entry) => !gone.has(entry.id));
    for (const id of gone) {
      state.harvestSelected.delete(id);
      dom.harvestGrid.querySelector(`[data-candidate-id="${id}"]`)?.closest(".harvest-card")?.remove();
    }
    // 数据与已渲染的 DOM 依然一致，版本号同步推进即可。
    state.harvestDataVersion += 1;
    state.harvestRenderedVersion = state.harvestDataVersion;
    dom.harvestCandidates.hidden = state.harvestCandidates.length === 0;
    paintHarvestSelection();

    const folder = folderById(folderId);
    setHarvestStatus(`已加入下载队列：${entries.length} 条 → ${folder ? folder.name : "所选文件夹"}`);
    const result = await queue.start();
    if (queue !== state.harvestQueue || result.active) return;
    if (result.counts.canceled) {
      setHarvestStatus(`已取消 ${result.counts.canceled} 条，已完成 ${result.counts.done} 条，失败 ${result.counts.failed} 条。`, result.counts.failed > 0);
      return;
    }
    setHarvestStatus(result.counts.failed
      ? `下载结束：成功 ${result.counts.done} 条，失败 ${result.counts.failed} 条，可在队列中重试。`
      : `下载完成：${result.counts.done} 条已入库。`, result.counts.failed > 0);
  }

  function startHarvestDownload() {
    return enqueueHarvest(state.harvestCandidates.filter((entry) => state.harvestSelected.has(entry.id)));
  }

  // 卡片和大图上的「保存这一张」
  async function saveSingleHarvest(id) {
    const entry = state.harvestCandidates.find((item) => item.id === id);
    if (!entry) return;
    const inLightbox = !dom.harvestLightbox.hidden;
    await enqueueHarvest([entry]);
    if (!inLightbox) return;
    // 存完这张后它已从列表移除，索引原地顺延到下一张
    if (!state.harvestCandidates.length) closeLightbox();
    else {
      state.lightboxIndex = Math.min(state.lightboxIndex, state.harvestCandidates.length - 1);
      paintLightbox();
    }
  }

  // ---- 文件夹选择器 ----

  function pickerRows() {
    const query = core.cleanText(dom.folderQuery.value).toLocaleLowerCase();
    const onlyNew = dom.onlyUnprofiled.checked;
    const byFolder = new Map();
    for (const profile of profiles()) {
      for (const folderId of profile.folderIds) byFolder.set(folderId, profile);
    }
    return state.folders
      .map((folder) => ({
        folder,
        depth: state.folderDepths.get(folder.id) || 0,
        profile: byFolder.get(folder.id) || null
      }))
      .filter((row) => !onlyNew || !row.profile)
      .filter((row) => !query || row.folder.name.toLocaleLowerCase().includes(query));
  }

  function renderPicker() {
    const rows = pickerRows();
    state.pickerRows = rows;
    if (state.pickerIndex >= rows.length) state.pickerIndex = Math.max(0, rows.length - 1);
    // 勾选框只给未建档的文件夹；已建档的仍然可以点开那份档案。
    dom.folderResults.innerHTML = rows.map((row, index) => `
      <div class="picker-row${index === state.pickerIndex ? " is-active" : ""}${
        state.pickerChecked.has(row.folder.id) ? " is-checked" : ""}"
        role="option" aria-selected="${index === state.pickerIndex}" data-picker-index="${index}">
        ${row.profile ? `<span class="picker-row__slot"></span>` : `
          <input class="picker-row__check" type="checkbox" data-picker-check="${core.escapeHtml(row.folder.id)}"
            ${state.pickerChecked.has(row.folder.id) ? "checked" : ""}
            aria-label="选择 ${core.escapeHtml(row.folder.name)}">`}
        <button class="picker-row__open" type="button" data-picker-index="${index}">
          <span class="picker-row__name" style="padding-left:${row.depth * 14}px">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3Z"/></svg>
            ${core.escapeHtml(row.folder.name)}
          </span>
          ${row.profile
            ? `<span class="picker-row__tag">已建档 · ${core.escapeHtml(row.profile.displayName || "未命名")}</span>`
            : ""}
        </button>
      </div>
    `).join("");
    dom.pickerEmpty.hidden = rows.length > 0;
    const picked = state.pickerChecked.size;
    dom.pickerCount.textContent = picked
      ? `已勾选 ${picked} 个 · 共 ${rows.length} 个文件夹`
      : (rows.length ? `${rows.length} 个文件夹` : "");
    dom.pickerConfirm.hidden = picked === 0;
    dom.pickerConfirm.textContent = `建立 ${picked} 份档案`;
    const active = dom.folderResults.querySelector(".picker-row.is-active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  async function openFolderPicker() {
    if (!(await confirmDiscard())) return;
    dom.folderQuery.value = "";
    state.pickerIndex = 0;
    state.pickerChecked = new Set();
    renderPicker();
    dom.folderPickerLayer.hidden = false;
    dom.folderQuery.focus();
  }

  function closeFolderPicker() {
    dom.folderPickerLayer.hidden = true;
    state.pickerRows = [];
  }

  function movePicker(step) {
    if (!state.pickerRows.length) return;
    const count = state.pickerRows.length;
    state.pickerIndex = (state.pickerIndex + step + count) % count;
    renderPicker();
  }

  // 已建档的文件夹不做成灰掉的死路：直接打开那份档案。
  async function choosePickerRow(index) {
    const row = state.pickerRows[index];
    if (!row) return;
    closeFolderPicker();
    if (row.profile) {
      await openProfile(row.profile);
      return;
    }
    await createProfileForFolder(row.folder);
  }

  // 批量建档：不逐个打开抽屉，建完直接回到列表。
  async function createProfilesForChecked() {
    const chosen = state.pickerRows.filter((row) => !row.profile && state.pickerChecked.has(row.folder.id));
    if (!chosen.length) return;
    for (const row of chosen) {
      const imported = core.extractLinksFromText(row.folder.description || "");
      storeApi.setProfile(state.store, state.library, core.createProfile({
        libraryPath: state.library.path,
        displayName: row.folder.name,
        folderIds: [row.folder.id],
        primaryFolderId: row.folder.id,
        identities: imported.identities,
        note: imported.note,
        syncDescription: true
      }));
    }
    if (!persistStore("批量建档保存失败")) return;
    state.pickerChecked = new Set();
    closeFolderPicker();
    renderAll();
    showToast(`已为 ${chosen.length} 个文件夹建立档案。`);
  }

  async function createProfileForFolder(folder) {
    const imported = core.extractLinksFromText(folder.description || "");
    await openProfile(core.createProfile({
      libraryPath: state.library.path,
      displayName: folder.name,
      folderIds: [folder.id],
      primaryFolderId: folder.id,
      identities: imported.identities,
      note: imported.note,
      syncDescription: true
    }));
  }

  async function addCurrentFolder() {
    if (!(await confirmDiscard())) return;
    const selected = await eagle.folder.getSelected();
    if (!selected.length) {
      showToast("请先在 Eagle 中选中一个画师文件夹。", true);
      return;
    }
    const folder = selected[0];
    const existing = storeApi.getProfile(state.store, state.library.path, folder.id);
    if (existing) {
      await openProfile(existing);
      return;
    }
    await createProfileForFolder(folder);
  }

  function setCardControlValues() {
    const appearance = core.normalizeCardAppearance(state.draft && state.draft.cardAppearance);
    dom.cardZoom.value = String(Math.round(appearance.zoom * 100));
    dom.cardPositionX.value = String(Math.round(appearance.offsetX));
    dom.cardPositionY.value = String(Math.round(appearance.offsetY));
    dom.cardZoomValue.value = `${Math.round(appearance.zoom * 100)}%`;
    dom.cardPositionXValue.value = `${Math.round(appearance.offsetX)}%`;
    dom.cardPositionYValue.value = `${Math.round(appearance.offsetY)}%`;
    document.querySelectorAll("[data-fit-mode]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.fitMode === appearance.fitMode);
    });
    dom.avatarClearButton.hidden = !avatarSource(state.draft);
  }

  function gradientCss(themeInput) {
    const theme = core.normalizeCardTheme(themeInput);
    const stops = theme.gradientStops.map((stop) => {
      const rgb = hexToRgb(stop.color);
      return `rgba(${rgb.join(",")},${(stop.opacity / 100).toFixed(2)}) ${stop.position}%`;
    }).join(",");
    return `linear-gradient(${theme.gradientAngle}deg,${stops})`;
  }

  function renderGradientEditor() {
    state.themeDraft = core.normalizeCardTheme(state.themeDraft);
    const theme = state.themeDraft;
    state.gradientStopIndex = clamp(state.gradientStopIndex, 0, theme.gradientStops.length - 1);
    const selected = theme.gradientStops[state.gradientStopIndex];
    dom.cardImageOpacity.value = String(Math.round(theme.imageOpacity));
    dom.cardImageOpacityValue.value = `${Math.round(theme.imageOpacity)}%`;
    dom.gradientStopTrack.style.setProperty("--gradient-preview", gradientCss(theme));
    dom.gradientStopTrack.innerHTML = theme.gradientStops.map((stop, index) => {
      const rgb = hexToRgb(stop.color);
      return `<button class="gradient-stop${index === state.gradientStopIndex ? " is-active" : ""}"
        type="button" data-gradient-stop="${index}" aria-label="编辑第 ${index + 1} 个渐变色标"
        style="left:${stop.position}%;--stop-color:rgba(${rgb.join(",")},${stop.opacity / 100})"></button>`;
    }).join("");
    dom.gradientStopColor.value = selected.color;
    dom.gradientStopOpacity.value = String(Math.round(selected.opacity));
    dom.gradientStopOpacityValue.value = `${Math.round(selected.opacity)}%`;
    const previous = theme.gradientStops[state.gradientStopIndex - 1];
    const next = theme.gradientStops[state.gradientStopIndex + 1];
    dom.gradientStopPosition.min = previous ? String(previous.position + 1) : "0";
    dom.gradientStopPosition.max = next ? String(next.position - 1) : "100";
    dom.gradientStopPosition.value = String(Math.round(selected.position));
    dom.gradientStopPositionValue.value = `${Math.round(selected.position)}%`;
    document.querySelectorAll("[data-gradient-angle]").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.gradientAngle) === theme.gradientAngle);
    });
  }

  function setCardEditorMode(mode) {
    if (!["background", "avatar", "theme"].includes(mode)) return;
    state.cardEditorMode = mode;
    document.querySelectorAll("[data-card-editor-mode]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.cardEditorMode === mode);
    });
    document.querySelectorAll("[data-card-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.cardPanel !== mode;
    });
    dom.cardStylePreview.classList.toggle("is-theme-editing", mode === "theme");
    dom.cardEditorHint.textContent = mode === "background"
      ? "拖动作品窗调整取景，滚轮缩放；“完整显示”不会裁掉原图。"
      : mode === "avatar"
        ? "头像设置已合并到卡片：也可以直接点击卡片上的头像。"
        : "渐变与背景透明度属于 Library 全局主题，修改会同步到全部卡片。";
  }

  // 外观编辑是低频工作；抽屉先给身份、来源和检查结果，让需要微调卡片的人再主动展开。
  function setCardEditorOpen(open) {
    state.cardEditorOpen = Boolean(open);
    dom.cardStyleEditorContent.hidden = !state.cardEditorOpen;
    dom.cardStyleToggle.setAttribute("aria-expanded", String(state.cardEditorOpen));
    dom.cardStyleToggle.textContent = state.cardEditorOpen ? "收起外观" : "编辑外观";
  }

  function renderCardAppearancePreview() {
    renderOverview();
    if (!state.draft) return;
    const appearance = core.normalizeCardAppearance(state.draft.cardAppearance);
    const automaticPreview = previewCache.get(state.draft.id) || "";
    dom.cardStylePreview.innerHTML = artistCardMarkup(state.draft, {
      folder: state.activeFolder,
      automaticPreview,
      previewMode: true,
      theme: state.themeDraft
    });
    dom.cardImageStatus.textContent = appearance.image
      ? (appearance.image.type === "eagle-item" ? "自定义 · Eagle 素材" : "自定义 · 本地图片")
      : (automaticPreview ? "自动代表图" : "暂无背景图");
    dom.cardBackgroundClearButton.hidden = !appearance.image;
  }

  function paintCardAppearancePreview() {
    if (!state.draft) return;
    const card = dom.cardStylePreview.querySelector(".artist-card");
    if (card) card.style.cssText = cardAppearanceStyle(state.draft, state.themeDraft);
    setCardControlValues();
  }

  function paintGlobalCardTheme() {
    const byId = new Map(profiles().map((profile) => [profile.id, profile]));
    for (const card of dom.artistGrid.querySelectorAll(".artist-card[data-profile-id]")) {
      const profile = byId.get(card.dataset.profileId);
      if (profile) card.style.cssText = cardAppearanceStyle(profile, state.themeDraft);
    }
    paintCardAppearancePreview();
    renderGradientEditor();
  }

  function renderCardAppearanceEditor() {
    setCardControlValues();
    renderCardAppearancePreview();
    renderGradientEditor();
    setCardEditorMode(state.cardEditorMode);
    setCardEditorOpen(state.cardEditorOpen);
    const available = state.draft && state.draft.identities.some((identity) =>
      identity.platform !== "danbooru" && identity.profileUrl
    );
    dom.avatarFromSourcesButton.disabled = !available;
    dom.avatarSourceState.textContent = available
      ? "读取公开页面头像；X、微博若要求登录，后续可由 EagleDrop 提供。"
      : "先连接一个社交账号或公开主页，才能尝试读取来源头像。";
  }

  function updateCardAppearanceFromControls() {
    if (!state.draft) return;
    state.draft.cardAppearance = core.normalizeCardAppearance({
      ...state.draft.cardAppearance,
      zoom: Number(dom.cardZoom.value) / 100,
      offsetX: Number(dom.cardPositionX.value),
      offsetY: Number(dom.cardPositionY.value)
    });
    paintCardAppearancePreview();
    setDirty(true);
  }

  function updateCardThemeFromControls() {
    const stops = state.themeDraft.gradientStops.map((stop) => ({ ...stop }));
    stops[state.gradientStopIndex] = {
      ...stops[state.gradientStopIndex],
      color: dom.gradientStopColor.value,
      opacity: Number(dom.gradientStopOpacity.value),
      position: Number(dom.gradientStopPosition.value)
    };
    state.themeDraft = core.normalizeCardTheme({
      ...state.themeDraft,
      imageOpacity: Number(dom.cardImageOpacity.value),
      gradientStops: stops
    });
    paintGlobalCardTheme();
    setDirty(true);
  }

  function beginGradientStopDrag(event) {
    const stop = event.target.closest("[data-gradient-stop]");
    if (!stop || event.button !== 0) return;
    state.gradientStopIndex = Number(stop.dataset.gradientStop);
    state.gradientStopDrag = { pointerId: event.pointerId };
    dom.gradientStopTrack.setPointerCapture(event.pointerId);
    renderGradientEditor();
    event.preventDefault();
  }

  function moveGradientStopDrag(event) {
    if (!state.gradientStopDrag || state.gradientStopDrag.pointerId !== event.pointerId) return;
    const bounds = dom.gradientStopTrack.getBoundingClientRect();
    const stops = state.themeDraft.gradientStops.map((stop) => ({ ...stop }));
    const previous = stops[state.gradientStopIndex - 1];
    const next = stops[state.gradientStopIndex + 1];
    const minimum = previous ? previous.position + 1 : 0;
    const maximum = next ? next.position - 1 : 100;
    stops[state.gradientStopIndex].position = clamp(
      (event.clientX - bounds.left) / Math.max(1, bounds.width) * 100,
      minimum,
      maximum
    );
    state.themeDraft = core.normalizeCardTheme({ ...state.themeDraft, gradientStops: stops });
    paintGlobalCardTheme();
    setDirty(true);
  }

  function endGradientStopDrag(event) {
    if (!state.gradientStopDrag || state.gradientStopDrag.pointerId !== event.pointerId) return;
    state.gradientStopDrag = null;
    if (dom.gradientStopTrack.hasPointerCapture(event.pointerId)) {
      dom.gradientStopTrack.releasePointerCapture(event.pointerId);
    }
  }

  function zoomCardWithWheel(event) {
    if (state.cardEditorMode !== "background" || !state.draft) return;
    event.preventDefault();
    const appearance = core.normalizeCardAppearance(state.draft.cardAppearance);
    const nextZoom = clamp(appearance.zoom + (event.deltaY < 0 ? 0.08 : -0.08), 0.5, 3);
    state.draft.cardAppearance = core.normalizeCardAppearance({
      ...appearance,
      fitMode: appearance.fitMode === "contain" && nextZoom > 1 ? "free" : appearance.fitMode,
      zoom: nextZoom
    });
    paintCardAppearancePreview();
    setDirty(true);
  }

  function renderAliases() {
    dom.aliasList.innerHTML = state.draft.aliases.map((alias, index) => `
      <span class="chip">${core.escapeHtml(alias)}
        <button type="button" data-remove-alias="${index}" aria-label="移除 ${core.escapeHtml(alias)}">×</button>
      </span>
    `).join("");
  }

  function genericIdentities() {
    return state.draft.identities.filter((identity) => !["x", "danbooru"].includes(identity.platform));
  }

  function renderLinks() {
    dom.linkList.innerHTML = genericIdentities().map((identity, index) => `
      <div class="link-row" data-link-index="${index}">
        <input class="link-label" type="text" maxlength="40" value="${core.escapeHtml(identity.label)}" placeholder="平台">
        <input class="link-url" type="url" value="${core.escapeHtml(identity.profileUrl)}" placeholder="https://">
        <button class="icon-button remove-link" type="button" title="移除链接" aria-label="移除链接">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="m9 7 1-3h4l1 3"/><path d="m7 7 1 13h8l1-13"/></svg>
        </button>
      </div>
    `).join("");
  }

  function renderXConnection() {
    const identity = core.identityForPlatform(state.draft, "x");
    dom.xDisconnected.hidden = Boolean(identity);
    dom.xConnected.hidden = !identity;
    if (!identity) {
      dom.xProfileUrl.value = "";
      return;
    }
    dom.xConnected.innerHTML = `
      <div class="connection-state__row">
        <div class="connection-state__copy">
          <strong>${core.escapeHtml(identity.handle ? `@${identity.handle}` : identity.label)}</strong>
          <input class="identity-url" type="url" spellcheck="false"
            data-identity-url="x" value="${core.escapeHtml(identity.profileUrl)}"
            placeholder="https://x.com/账号" aria-label="X 主页链接">
        </div>
        <span class="source-chip is-confirmed"><i></i>已确认</span>
      </div>
      <div class="connection-state__actions">
        <button class="text-button" type="button" data-open-identity="x">打开主页</button>
        <button class="text-button text-button--muted" type="button" data-remove-identity="x">移除连接</button>
      </div>
    `;
  }

  function renderDanbooruConnection() {
    const candidateIdentity = core.identityForPlatform(state.draft, "danbooru");
    const identity = candidateIdentity && candidateIdentity.externalId && candidateIdentity.canonicalName
      ? candidateIdentity
      : null;
    dom.danbooruDisconnected.hidden = Boolean(identity);
    dom.danbooruConnected.hidden = !identity;
    if (!identity) {
      // 很多画师的「其他主页」里已经存着 danbooru.donmai.us/posts?tags=xxx，
      // 直接把标签抠出来预填，省去用户手动猜罗马字写法。
      if (!dom.danbooruQuery.value) {
        const guess = state.draft.identities
          .map((entry) => core.danbooruTagFromUrl(entry.profileUrl))
          .find(Boolean);
        if (guess) {
          dom.danbooruQuery.value = guess;
          setDanbooruSearchState(`已从既有链接填入「${guess}」，点搜索确认。`);
        }
      }
      renderDanbooruCandidates();
      return;
    }
    const latest = state.draft.updates[0];
    dom.danbooruConnected.innerHTML = `
      <div class="connection-state__row">
        <div class="connection-state__copy">
          <strong>${core.escapeHtml(identity.canonicalName)}</strong>
          <span>Artist #${core.escapeHtml(identity.externalId)}${identity.lastCheckedAt ? ` · 检查于 ${core.escapeHtml(core.formatDate(identity.lastCheckedAt))}` : ""}</span>
          <input class="identity-url" type="url" spellcheck="false"
            data-identity-url="danbooru" value="${core.escapeHtml(identity.profileUrl)}"
            placeholder="https://danbooru.donmai.us/artists/…" aria-label="Danbooru 画师页链接">
        </div>
        <span class="source-chip is-confirmed"><i></i>已绑定</span>
      </div>
      <div class="connection-state__actions">
        <button class="text-button" type="button" data-check-danbooru>${identity.lastCheckedAt ? "检查新收录" : "首次检查收录"}</button>
        <button class="text-button" type="button" data-open-identity="danbooru">打开画师页</button>
        <button class="text-button text-button--muted" type="button" data-remove-identity="danbooru">移除连接</button>
      </div>
      ${latest ? `<span>最近记录：Danbooru #${core.escapeHtml(latest.externalId)}</span>` : ""}
    `;
  }

  function renderDanbooruCandidates() {
    dom.danbooruResults.hidden = state.danbooruCandidates.length === 0;
    dom.danbooruResults.innerHTML = state.danbooruCandidates.map((candidate, index) => `
      <button class="candidate" type="button" data-danbooru-candidate="${index}">
        <strong>${core.escapeHtml(candidate.canonicalName)} · Artist #${core.escapeHtml(candidate.externalId)}</strong>
        <span>${core.escapeHtml(candidate.aliases.length ? candidate.aliases.join(" · ") : "没有登记其他名称")}</span>
      </button>
    `).join("");
  }

  function renderOverview() {
    const draft = state.draft;
    if (!draft) return;
    const cover = cardImageSource(draft, previewCache.get(draft.id));
    const extras = draft.folderIds.filter(id => id !== draft.primaryFolderId);
    dom.linkedFolders.hidden = !extras.length;
    dom.linkedFolders.innerHTML = "附加文件夹" + extras.map(id =>
      `<button type="button" title="仅解除关联，不移动文件" data-unlink-folder="${core.escapeHtml(id)}">${core.escapeHtml(folderById(id)?.name || id)} ×</button>`).join("");
    const total = countCache.get(draft.id);
    const facts = [total == null ? "" : core.formatItemCount(total),
      draft.identities.length + " 个来源", unreadUpdates(draft) + " 条未读"].filter(Boolean);
    const folder = state.activeFolder?.name || "未关联文件夹";
    const html = `${avatarMarkup(draft)}
      <div class="overview-copy"><strong>${core.escapeHtml(folder)}</strong>
      <span>${core.escapeHtml(facts.join("　·　"))}</span></div>
      ${cover ? `<img class="overview-cover" alt="代表作" src="${core.escapeHtml(cover)}">` : ""}`;
    if (dom.profileOverview._markup !== html) {
      dom.profileOverview.innerHTML = html;
      dom.profileOverview._markup = html;
    }
  }

  function renderDrawer() {
    const draft = state.draft;
    if (!draft) return;
    dom.drawerTitle.textContent = draft.displayName || "新建画师档案";
    dom.displayName.value = draft.displayName;
    dom.note.value = draft.note;
    dom.syncDescription.checked = draft.syncDescription;
    dom.deleteButton.hidden = !storeApi.getProfile(state.store, state.library.path, draft.id);
    renderCardAppearanceEditor();
    renderProfileCheck();
    renderAliases();
    renderLinks();
    renderXConnection();
    renderDanbooruConnection();
    updateSaveState();
  }

  function setDirty(value) {
    state.dirty = Boolean(value);
    updateSaveState();
  }

  function updateSaveState() {
    dom.saveState.textContent = state.dirty ? "有未保存修改" : "已保存";
    dom.saveState.classList.toggle("is-dirty", state.dirty);
  }

  function syncGenericLinksFromDom() {
    const special = state.draft.identities.filter((identity) => ["x", "danbooru"].includes(identity.platform));
    const generic = Array.from(dom.linkList.querySelectorAll(".link-row")).map((row, index) => {
      const previous = genericIdentities()[index] || {};
      const profileUrl = row.querySelector(".link-url").value;
      const detectedPlatform = core.platformForUrl(profileUrl);
      return core.normalizeIdentity({
        ...previous,
        platform: detectedPlatform === "danbooru" ? "website" : detectedPlatform,
        label: row.querySelector(".link-label").value,
        profileUrl,
        status: "confirmed",
        provenance: previous.provenance || "user"
      });
    }).filter((identity) => identity.profileUrl);
    state.draft.identities = [...special, ...generic];
  }

  function handleFromXUrl(url) {
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      return parts[0] === "i" ? "" : (parts[0] || "").replace(/^@/, "");
    } catch (_) {
      return "";
    }
  }

  // 平台身份的链接以前是只读的，写错只能"移除连接"再重加。
  // 现在就地可改；返回填了内容但格式不合法的平台，交由保存流程拦截。
  function syncPlatformIdentitiesFromDom() {
    const invalid = [];
    for (const input of dom.profileForm.querySelectorAll("[data-identity-url]")) {
      const platform = input.dataset.identityUrl;
      const identity = core.identityForPlatform(state.draft, platform);
      if (!identity) continue;
      const raw = core.cleanText(input.value);
      if (!raw) continue;
      const url = core.normalizeUrl(raw);
      if (!url) {
        invalid.push(identity.label || platform);
        continue;
      }
      if (url === identity.profileUrl) continue;
      const next = { ...identity, profileUrl: url };
      if (platform === "x") next.handle = handleFromXUrl(url);
      state.draft.identities = [
        ...state.draft.identities.filter((entry) => entry.platform !== platform),
        core.normalizeIdentity(next)
      ];
    }
    return invalid;
  }

  function collectDraftFromForm() {
    state.invalidIdentityLabels = syncPlatformIdentitiesFromDom();
    syncGenericLinksFromDom();
    state.draft = core.createProfile({
      ...state.draft,
      displayName: dom.displayName.value,
      note: dom.note.value,
      syncDescription: dom.syncDescription.checked
    });
    return state.draft;
  }

  // 统一的落盘出口：写失败必须让用户看见，不能静默丢数据。
  function persistStore(failureMessage) {
    const result = storeApi.saveWithStatus(eagle, window.localStorage, state.store, state.library);
    if (!result.ok) {
      const detail = result.error && result.error.message ? `：${result.error.message}` : "。";
      showToast(`${failureMessage || "档案数据保存失败"}${detail}`, true);
      return false;
    }
    if (!result.fileSaved) {
      showToast("档案暂时只写入了浏览器本地存储，未能写入资源库文件。", true);
    } else if (result.preservedCorruptPath) {
      showToast("检测到已损坏的旧档案文件，已改名保留，本次数据写入新文件。", true);
    }
    return true;
  }

  function storedProfile(profileId) {
    return profiles().find((entry) => entry.id === profileId) || null;
  }

  // 后台检查、收件箱保存和抽屉编辑会并行发生。已打开的抽屉不重绘表单，
  // 只合入运行态，避免打断用户正在输入的文字，同时保证之后保存不会回滚它。
  function syncOpenDraftRuntime(profileId) {
    if (!state.draft || state.draft.id !== profileId) return;
    const latest = storedProfile(profileId);
    if (!latest) return;
    state.activeProfile = core.createProfile(latest);
    state.draft = core.mergeProfileRuntime(state.draft, latest);
  }

  async function persistDraft(options) {
    const config = options || {};
    const draft = collectDraftFromForm();
    if (!draft.displayName) {
      dom.displayName.focus();
      showToast("请填写显示名称。", true);
      return null;
    }
    if (state.invalidIdentityLabels && state.invalidIdentityLabels.length) {
      const target = dom.profileForm.querySelector("[data-identity-url]");
      if (target) target.focus();
      showToast(`${state.invalidIdentityLabels.join("、")} 的链接格式不正确，请检查后再保存。`, true);
      return null;
    }
    if (state.libraryEpoch !== state.draftEpoch ||
        draft.folderIds.some(id => !state.activeProfile.folderIds.includes(id) &&
          profiles().some(other => other.id !== draft.id && other.folderIds.includes(id)))) {
      showToast("资源库或关联关系已改变，请重新打开档案。", true);
      return null;
    }
    const latest = storedProfile(draft.id);
    const merged = latest ? core.mergeProfileRuntime(draft, latest) : draft;
    if (latest && latest.folderIds.join() !== merged.folderIds.join()) countCache.delete(draft.id);
    const saved = storeApi.setProfile(state.store, state.library, merged);
    storeApi.setCardTheme(state.store, state.library, state.themeDraft);
    if (!persistStore("档案数据保存失败。")) return null;
    if (config.syncDescription !== false && saved.syncDescription && state.activeFolder) {
      state.activeFolder.description = core.buildDescription(saved);
      await state.activeFolder.save();
    }
    state.activeProfile = saved;
    dismissAvatar();
    state.draft = cloneProfile(saved);
    state.themeDraft = cloneCardTheme(storeApi.getCardTheme(state.store, state.library.path));
    state.dirty = false;
    renderAll();
    renderDrawer();
    return saved;
  }

  async function saveProfile(event) {
    if (event) event.preventDefault();
    const saved = await persistDraft();
    if (saved) showToast(saved.syncDescription ? "档案与 Eagle 文件夹注释已保存。" : "档案已保存。");
  }

  async function closeDrawer() {
    if (dom.drawerLayer.classList.contains("is-closing")) return;
    if (!(await confirmDiscard())) return;
    state.dirty = false;
    dismissAvatar();
    dom.drawerLayer.classList.add("is-closing");
    window.setTimeout(() => {
      if (!dom.drawerLayer.classList.contains("is-closing")) return;
      dom.drawerLayer.hidden = true;
      dom.drawerLayer.classList.remove("is-closing");
      state.activeProfile = null;
      state.activeFolder = null;
      state.draft = null;
      state.themeDraft = null;
      state.profileCheck = null;
      state.profileCheckRun = null;
      renderLibrary();
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260);
  }

  function addAlias() {
    const additions = core.normalizeAliases(dom.aliasInput.value);
    if (!additions.length) return;
    state.draft.aliases = core.normalizeAliases([...state.draft.aliases, ...additions]);
    dom.aliasInput.value = "";
    renderAliases();
    renderCardAppearancePreview();
    setDirty(true);
  }

  function addLink() {
    syncGenericLinksFromDom();
    state.draft.identities.push(core.normalizeIdentity({
      id: core.createId("identity"),
      platform: "website",
      label: "主页",
      profileUrl: "https://",
      status: "confirmed",
      provenance: "user"
    }));
    renderLinks();
    renderCardAppearancePreview();
    setDirty(true);
    const row = dom.linkList.lastElementChild;
    if (row) row.querySelector(".link-label").focus();
  }

  function setIdentity(identity) {
    state.draft.identities = [
      ...state.draft.identities.filter((entry) => entry.platform !== identity.platform),
      identity
    ];
    renderCardAppearancePreview();
    setDirty(true);
  }

  function removeIdentity(platform) {
    state.draft.identities = state.draft.identities.filter((identity) => identity.platform !== platform);
    offerAvatar();
    setDirty(true);
    renderXConnection();
    renderDanbooruConnection();
    renderCardAppearancePreview();
  }

  function connectX() {
    const url = core.normalizeUrl(dom.xProfileUrl.value);
    if (!url || core.platformForUrl(url) !== "x") {
      showToast("请填写有效的 X / Twitter 主页链接。", true);
      return;
    }
    setIdentity(core.normalizeIdentity({
      platform: "x",
      label: "X",
      profileUrl: url,
      handle: handleFromXUrl(url),
      status: "confirmed",
      provenance: "user"
    }));
    renderXConnection();
    offerAvatar();
  }

  function setDanbooruSearchState(message, isError) {
    dom.danbooruSearchState.textContent = message || "";
    dom.danbooruSearchState.hidden = !message;
    dom.danbooruSearchState.classList.toggle("is-error", Boolean(isError));
  }

  async function searchDanbooru() {
    const query = core.cleanText(dom.danbooruQuery.value);
    if (!query) {
      dom.danbooruQuery.focus();
      setDanbooruSearchState("请先填写 Danbooru 画师标签。", true);
      return;
    }
    dom.searchDanbooruButton.disabled = true;
    dom.searchDanbooruButton.textContent = "搜索中…";
    setDanbooruSearchState(`正在 Danbooru 上查找「${query}」…`);
    try {
      state.danbooruCandidates = await connectors.searchArtists(query);
      renderDanbooruCandidates();
      // Danbooru 的画师标签是罗马字，日文/中文名基本查不到，
      // 这一点必须讲明白，否则用户只会看到"没有结果"而不知道为什么。
      if (!state.danbooruCandidates.length) {
        setDanbooruSearchState(/[^\x00-\x7F]/.test(query)
          ? `没有找到「${query}」。Danbooru 的画师标签是罗马字，试试拼音或英文写法。`
          : `没有找到「${query}」。可以到 Danbooru 上确认该画师的标签写法。`, true);
      } else {
        setDanbooruSearchState(`找到 ${state.danbooruCandidates.length} 个候选，点击其中一个完成绑定。`);
      }
    } catch (error) {
      setDanbooruSearchState(error.message || "Danbooru 搜索失败。", true);
    } finally {
      dom.searchDanbooruButton.disabled = false;
      dom.searchDanbooruButton.textContent = "搜索";
    }
  }

  async function bindDanbooru(index) {
    const candidate = state.danbooruCandidates[index];
    if (!candidate) return;
    dom.danbooruResults.setAttribute("aria-busy", "true");
    try {
      const draft = state.draft;
      const detail = await connectors.getArtist(candidate.externalId);
      if (draft !== state.draft) return;
      setIdentity(connectors.createDanbooruIdentity(detail));
      offerAvatar();
      state.danbooruCandidates = [];
      renderDanbooruConnection();
      showToast(`已绑定 Danbooru：${detail.canonicalName}。保存档案后生效。`);
    } catch (error) {
      showToast(error.message || "读取 Danbooru 画师详情失败。", true);
    } finally {
      dom.danbooruResults.removeAttribute("aria-busy");
    }
  }

  async function checkDanbooru() {
    collectDraftFromForm();
    const identity = core.identityForPlatform(state.draft, "danbooru");
    if (!identity) return;
    const button = dom.danbooruConnected.querySelector("[data-check-danbooru]");
    if (button) {
      button.disabled = true;
      button.textContent = "正在检查…";
    }
    try {
      const raw = await connectors.fetchUpdates(identity, { limit: 24 });
      // 与卡片上的检查同一口径：水位线之前的不算新，首次检查只建立基线。
      const incoming = core.applyUpdateBaseline(raw, identity.lastSeenPostId);
      const known = new Set(state.draft.updates.map((entry) => entry.id));
      const newCount = incoming.filter((entry) => !entry.seen && !known.has(entry.id)).length;
      state.draft.updates = core.mergeUpdates(state.draft.updates, incoming);
      const latestId = String(core.highestPostId(raw, identity.lastSeenPostId));
      setIdentity(core.normalizeIdentity({
        ...identity,
        lastCheckedAt: Date.now(),
        lastSeenPostId: latestId,
        lastError: ""
      }));
      const saved = await persistDraft({ syncDescription: false });
      if (saved) {
        showToast(newCount
          ? `发现 ${newCount} 条 Danbooru 新收录，已放入更新收件箱。`
          : "检查完成，没有发现新的 Danbooru 收录。");
        if (newCount) flashMascot("found");
      }
    } catch (error) {
      const failedIdentity = core.normalizeIdentity({ ...identity, lastCheckedAt: Date.now(), lastError: error.message });
      setIdentity(failedIdentity);
      renderDanbooruConnection();
      showToast(error.message || "检查 Danbooru 更新失败。", true);
    }
  }

  // 卡片上的「检查更新」。抽屉里那份操作的是 state.draft，
  // 这里直接作用于已存档案，两条路径互不干扰。
  async function checkProfileUpdatesForProfile(profileInput, options) {
    const config = options || {};
    const profile = core.createProfile(profileInput);
    const identity = core.identityForPlatform(profile, "danbooru");
    const result = {
      profileId: profile.id,
      status: "unavailable",
      checked: false,
      newCount: 0,
      error: "",
      identity: identity ? core.normalizeIdentity(identity) : null
    };
    if (!identity || !identity.externalId) {
      result.error = "尚未绑定 Danbooru";
      return result;
    }
    const stamp = (entry, extra) => entry === identity || (identity.id && entry.id === identity.id)
      ? core.normalizeIdentity({ ...entry, lastCheckedAt: Date.now(), ...extra })
      : entry;
    try {
      const raw = await connectors.fetchUpdates(identity, { limit: 24 });
      const incoming = core.applyUpdateBaseline(raw, identity.lastSeenPostId);
      const known = new Set((profile.updates || []).map((entry) => entry.id));
      result.newCount = incoming.filter((entry) => !entry.seen && !known.has(entry.id)).length;
      const latestId = String(core.highestPostId(raw, identity.lastSeenPostId));
      const savedProfile = storeApi.setProfile(state.store, state.library, core.createProfile({
        ...profile,
        updates: core.mergeUpdates(profile.updates, incoming),
        identities: profile.identities.map((entry) => stamp(entry, {
          lastSeenPostId: latestId,
          lastError: ""
        }))
      }));
      if (!persistStore(config.failureMessage || "更新检查结果保存失败")) {
        result.status = "error";
        result.error = "检查结果未能保存";
        return result;
      }
      syncOpenDraftRuntime(savedProfile.id);
      result.status = "ok";
      result.checked = true;
      result.identity = core.identityForPlatform(profiles().find((entry) => entry.id === profile.id) || profile, "danbooru");
      return result;
    } catch (error) {
      const message = error && error.message ? error.message : "更新检查失败";
      const savedProfile = storeApi.setProfile(state.store, state.library, core.createProfile({
        ...profile,
        identities: profile.identities.map((entry) => stamp(entry, { lastError: message }))
      }));
      persistStore(config.failureMessage || "更新检查结果保存失败");
      syncOpenDraftRuntime(savedProfile.id);
      result.status = "error";
      result.error = message;
      return result;
    }
  }

  async function checkProfileUpdatesFromCard(profileId) {
    const profile = profiles().find((entry) => entry.id === profileId);
    if (!profile) return;
    const cardOf = () => dom.artistGrid.querySelector(
      `.artist-card[data-profile-id="${CSS.escape(profileId)}"]`);

    cardOf()?.classList.add("is-checking");
    refreshMascot();
    let result;
    try {
      result = await checkProfileUpdatesForProfile(profile, {});
    } finally {
      cardOf()?.classList.remove("is-checking");
      refreshMascot();
    }
    if (result.status === "unavailable" || result.status === "error") {
      cardOf()?.classList.add("is-result-error");
      window.setTimeout(() => cardOf()?.classList.remove("is-result-error"), 1500);
      showToast(`${profile.displayName || "这位创作者"}：${result.error || "检查失败"}`, true);
      return result;
    }
    renderLibrary();
    const kind = result.newCount ? "new" : "none";
    const node = cardOf();
    if (node) {
      node.classList.remove("is-result-new", "is-result-none", "is-result-error");
      void node.offsetWidth;
      node.classList.add(`is-result-${kind}`);
      window.setTimeout(() => node.classList.remove(`is-result-${kind}`), 1500);
    }
    showToast(result.newCount
      ? `${profile.displayName}：发现 ${result.newCount} 条新收录，已放入待处理。`
      : `${profile.displayName}：没有新的 Danbooru 收录。`, false, result.newCount ? "success" : "notice", result.newCount ? "found" : "");
    return result;
  }

  function waitBriefly(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  async function performBackgroundUpdateBatch(options) {
    const config = options || {};
    const generation = state.contextGeneration;
    const list = profiles();
    const result = { checked: 0, newCount: 0, failed: 0, skipped: 0, reason: config.manual ? "manual" : "scheduled" };

    for (let index = 0; index < list.length; index += 1) {
      if (generation !== state.contextGeneration) return null;
      const profile = list[index];
      const identity = core.identityForPlatform(profile, "danbooru");
      if (!identity || !identity.externalId) {
        result.skipped += 1;
        continue;
      }
      result.checked += 1;
      const stamp = (entry, extra) => entry === identity || (identity.id && entry.id === identity.id)
        ? core.normalizeIdentity({ ...entry, lastCheckedAt: Date.now(), ...extra })
        : entry;
      try {
        const raw = await connectors.fetchUpdates(identity, { limit: 24 });
        if (generation !== state.contextGeneration) return null;
        const incoming = core.applyUpdateBaseline(raw, identity.lastSeenPostId);
        const known = new Set((profile.updates || []).map((entry) => entry.id));
        const newCount = incoming.filter((entry) => !entry.seen && !known.has(entry.id)).length;
        const latestId = String(core.highestPostId(raw, identity.lastSeenPostId));
        result.newCount += newCount;
        storeApi.setProfile(state.store, state.library, core.createProfile({
          ...profile,
          updates: core.mergeUpdates(profile.updates, incoming),
          identities: profile.identities.map((entry) => stamp(entry, {
            lastSeenPostId: latestId,
            lastError: ""
          }))
        }));
      } catch (error) {
        result.failed += 1;
        storeApi.setProfile(state.store, state.library, core.createProfile({
          ...profile,
          identities: profile.identities.map((entry) => stamp(entry, {
            lastError: error && error.message ? error.message : "更新检查失败"
          }))
        }));
      }
      // 匿名 Danbooru 请求串行并留短间隔，避免一次检查几十位时主动触发限流。
      if (index < list.length - 1) await waitBriefly(350);
    }

    if (generation !== state.contextGeneration) return null;
    const completed = automation.withCompletedRun(backgroundSettings(), result, Date.now());
    storeApi.setBackgroundUpdates(state.store, state.library, completed);
    persistStore("后台更新结果保存失败");
    renderAll();

    if (!config.manual && result.newCount > 0 && eagle.notification && eagle.notification.show) {
      await eagle.notification.show({
        title: "画师 Library 有新收录",
        body: `发现 ${result.newCount} 条新线索，已放入更新收件箱。`,
        icon: "design/motuan-01/icon.png",
        mute: false,
        duration: 6000
      });
    }
    return result;
  }

  async function runBackgroundUpdates(options) {
    if (state.backgroundRun) return state.backgroundRun;
    const config = options || {};
    const task = performBackgroundUpdateBatch(config);
    state.backgroundRun = task;
    renderBackgroundUpdates();
    try {
      const result = await task;
      if (!result) return null;
      if (config.manual) {
        showToast(result.newCount
          ? `检查 ${result.checked} 位，发现 ${result.newCount} 条新线索。`
          : `检查 ${result.checked} 位，没有发现新线索${result.failed ? `；${result.failed} 位检查失败` : ""}。`,
        false, result.newCount ? "success" : "notice", result.newCount ? "found" : "");
      } else if (result.newCount && dom.mascotButton.dataset.mood !== "sleepy") {
        flashMascot("found");
      }
      return result;
    } finally {
      if (state.backgroundRun === task) state.backgroundRun = null;
      renderBackgroundUpdates();
      scheduleBackgroundUpdates(state.contextGeneration);
    }
  }

  function scheduleBackgroundUpdates(generation) {
    window.clearTimeout(state.backgroundTimer);
    state.backgroundTimer = 0;
    if (!state.store || !state.library || generation !== state.contextGeneration) return;
    const settings = backgroundSettings();
    renderBackgroundUpdates();
    if (!settings.enabled || state.backgroundRun) return;
    const delay = automation.delayUntilDue(settings);
    if (delay == null) return;
    state.backgroundTimer = window.setTimeout(() => {
      if (generation !== state.contextGeneration) return;
      runBackgroundUpdates({ manual: false });
    }, Math.max(1000, Math.min(delay, 2147483647)));
  }

  function setBackgroundUpdatesEnabled(enabled) {
    const current = backgroundSettings();
    const next = automation.normalizeSettings({
      ...current,
      enabled,
      nextRunAt: enabled
        ? (current.lastRunAt ? Date.now() + automation.intervalMs(current) : Date.now() + 5000)
        : 0
    });
    storeApi.setBackgroundUpdates(state.store, state.library, next);
    if (persistStore("后台更新设置保存失败")) {
      renderBackgroundUpdates();
      scheduleBackgroundUpdates(state.contextGeneration);
    }
  }

  function setBackgroundUpdatesInterval(hours) {
    const current = backgroundSettings();
    const next = automation.withNextRun({ ...current, intervalHours: hours }, Date.now());
    storeApi.setBackgroundUpdates(state.store, state.library, next);
    if (persistStore("后台更新设置保存失败")) {
      renderBackgroundUpdates();
      scheduleBackgroundUpdates(state.contextGeneration);
    }
  }

  function setAuditStatus(message, isError) {
    dom.auditStatus.textContent = message || "";
    dom.auditStatus.hidden = !message;
    dom.auditStatus.classList.toggle("is-error", Boolean(isError));
  }

  async function readProfileAudit(profileInput, matches = auditor.matchFolders(profiles(), state.folders)) {
    const profile = core.createProfile(profileInput);
    const folders = profile.folderIds.map(folderById).filter(Boolean);
    if (!profile.folderIds.length) {
      return {
        result: auditor.auditProfile(profile, folders, [], matches),
        error: "这位创作者还没有关联 Eagle 文件夹。"
      };
    }
    try {
      const found = await eagle.item.get({ folders: profile.folderIds, limit: 120 });
      const items = Array.isArray(found) ? found : [];
      return { result: auditor.auditProfile(profile, folders, items, matches), error: "" };
    } catch (error) {
      return {
        result: null,
        error: error && error.message ? error.message : "读取图库失败"
      };
    }
  }

  function renderProfileCheck() {
    if (!dom.profileCheckSummary || !state.draft) return;
    const check = state.profileCheck && state.profileCheck.profileId === state.draft.id
      ? state.profileCheck
      : null;
    const running = Boolean(state.profileCheckRun);
    dom.profileCheckButton.disabled = running;
    dom.profileCheckButton.textContent = running ? "检查中…" : "检查此创作者";
    dom.profileCheckRetryButton.hidden = !check || check.status !== "done"
      || (!check.localError && !(check.external && check.external.status === "error"));
    dom.profileCheckRetryButton.disabled = running;
    if (!check) {
      dom.profileCheckSummary.textContent = "还没有检查过这位创作者。";
      dom.profileCheckStatus.hidden = true;
      dom.profileCheckResults.innerHTML = "";
      return;
    }
    if (check.status === "running") {
      dom.profileCheckSummary.textContent = "正在检查来源与图库证据…";
      dom.profileCheckStatus.textContent = "不会自动写入档案；图库检查最多抽样 120 张素材。";
      dom.profileCheckStatus.hidden = false;
      dom.profileCheckStatus.classList.remove("is-error");
      dom.profileCheckResults.innerHTML = "";
      return;
    }
    const external = check.external || {};
    const local = check.local;
    const externalText = external.status === "ok"
      ? (external.newCount ? `来源：发现 ${external.newCount} 条新收录，已放入待处理。` : "来源：没有新的收录。")
      : `来源：${external.error || "未绑定可检查的 Danbooru 来源"}`;
    const localText = local
      ? `图库：抽样 ${local.scannedItems} 张，${local.suggestions.length} 条可确认建议，${local.gaps.length} 项缺口。`
      : `图库：${check.localError || "检查失败"}`;
    dom.profileCheckSummary.textContent = `${externalText} ${localText}`;
    const stamp = check.finishedAt ? `完成于 ${core.formatDate(check.finishedAt)}` : "";
    dom.profileCheckStatus.textContent = stamp;
    dom.profileCheckStatus.hidden = !stamp;
    dom.profileCheckStatus.classList.toggle("is-error", Boolean(check.localError || external.status === "error"));
    if (!local) {
      dom.profileCheckResults.innerHTML = "";
      return;
    }
    const result = { ...local, profileId: state.draft.id };
    const body = result.suggestions.length || result.gaps.length
      ? `${result.suggestions.map((entry) => auditSuggestionMarkup(result, entry)).join("")}
         ${result.gaps.map((gap) => `<div class="audit-gap">${core.escapeHtml(gap.label)}</div>`).join("")}`
      : `<div class="profile-check__complete">当前抽样没有发现明显缺口。</div>`;
    dom.profileCheckResults.innerHTML = body;
  }

  async function runProfileCheck(profileId) {
    if (state.profileCheckRun) return state.profileCheckRun;
    const profile = profiles().find((entry) => entry.id === profileId);
    if (!profile) return null;
    const startedAt = Date.now();
    state.profileCheck = {
      profileId,
      status: "running",
      external: null,
      local: null,
      localError: "",
      startedAt
    };
    renderProfileCheck();
    const task = (async () => {
      const external = await checkProfileUpdatesForProfile(profile, {});
      const fresh = profiles().find((entry) => entry.id === profileId) || profile;
      const local = await readProfileAudit(fresh);
      state.profileCheck = {
        profileId,
        status: "done",
        external,
        local: local.result,
        localError: local.error,
        startedAt,
        finishedAt: Date.now()
      };
      renderAll();
      if (state.draft && state.draft.id === profileId) renderProfileCheck();
      const suggestionCount = local.result ? local.result.suggestions.length : 0;
      if (external.status === "error" && local.error) {
        showToast(`${fresh.displayName}：来源与图库检查都失败了。`, true);
      } else {
        showToast(`${fresh.displayName}：检查完成${suggestionCount ? `，有 ${suggestionCount} 条档案建议` : "，没有新的档案建议"}。`, false,
          suggestionCount ? "notice" : "success");
      }
      return state.profileCheck;
    })();
    state.profileCheckRun = task;
    renderProfileCheck();
    try {
      return await task;
    } finally {
      if (state.profileCheckRun === task) state.profileCheckRun = null;
      renderProfileCheck();
    }
  }

  function cancelAudit() {
    state.auditGeneration++;
    state.auditRunning = false;
  }

  async function runGalleryAudit() {
    if (state.auditRunning) return;
    const generation = state.auditGeneration + 1;
    state.auditGeneration = generation;
    state.auditRunning = true;
    state.auditResults = [];
    renderAudit();
    const all = profiles();
    const online = dom.auditAvatars.checked;
    const list = dom.auditScope.value === "all"
      ? all
      : all.filter((profile) => core.matchProfile(profile, dom.searchInput.value)).filter(profileMatchesFilter);
    if (!list.length) {
      state.auditRunning = false;
      setAuditStatus("当前筛选没有可检查的创作者。", true);
      renderAudit();
      return;
    }
    try {
      const matches = auditor.matchFolders(all, state.folders);
      for (let index = 0; index < list.length; index += 1) {
        if (generation !== state.auditGeneration) return;
        const profile = list[index];
        setAuditStatus(`正在扫描 ${index + 1} / ${list.length}：${profile.displayName || "未命名创作者"}…`);
        const local = await readProfileAudit(profile, matches);
        if (generation !== state.auditGeneration) return;
        const result = local.result || auditor.auditProfile(profile, [], [], matches);
        if (online && !profile.avatar && auditor.publicSources(profile).length) {
          const face = await findPublicFace(profile, () => generation === state.auditGeneration);
          if (generation !== state.auditGeneration) return;
          if (face) {
            const id = "public-avatar:" + face.source;
            if (!profile.ignoredSuggestions.includes(id)) {
              result.suggestions.unshift({id, kind:"avatar", value:face.dataUrl, face,
                label:"采用公开头像", evidence:face.source});
              result.gaps = result.gaps.filter(gap => gap.kind !== "avatar");
            }
          } else {
            result.gaps.push({ kind:"avatar", label:"无法获取公开头像，可能需要登录或网络不可用" });
          }
        }
        if (local.error) {
          result.readError = local.error;
          result.gaps = [...result.gaps, { kind: "read-error", label: `图库读取失败：${local.error}` }];
        }
        state.auditResults.push(result);
        if ((index + 1) % 4 === 0 || index === list.length - 1) renderAudit();
      }
      const summary = auditor.summarize(state.auditResults);
      setAuditStatus(`扫描完成：${summary.actionableProfiles} 位创作者有可确认建议；没有任何内容被自动写回。`);
    } catch (error) {
      setAuditStatus(error.message || "图库扫描失败。", true);
    } finally {
      if (generation === state.auditGeneration) {
        state.auditRunning = false;
        renderAudit();
      }
    }
  }

  function auditResultForProfile(profileId) {
    if (!dom.drawerLayer.hidden && state.profileCheck && state.profileCheck.profileId === profileId && state.profileCheck.local) {
      return state.profileCheck.local;
    }
    return state.auditResults.find((entry) => entry.profileId === profileId) || null;
  }

  function removeAuditSuggestion(profileId, suggestionId, kind) {
    const results = [];
    const globalResult = state.auditResults.find((entry) => entry.profileId === profileId);
    if (globalResult) results.push(globalResult);
    if (state.profileCheck && state.profileCheck.profileId === profileId && state.profileCheck.local) {
      results.push(state.profileCheck.local);
    }
    for (const result of results) {
      result.suggestions = result.suggestions.filter(entry => entry.id !== suggestionId && !(kind === "avatar" && entry.kind === "avatar"));
      if (kind === "identity") result.gaps = result.gaps.filter((entry) => entry.kind !== "identity");
      if (kind === "avatar") result.gaps = result.gaps.filter((entry) => entry.kind !== "avatar");
    }
  }

  async function ignoreAuditSuggestion(profileId, suggestionId) {
    const profile = profiles().find((entry) => entry.id === profileId);
    const result = auditResultForProfile(profileId);
    const suggestion = result && result.suggestions.find((entry) => entry.id === suggestionId);
    if (!profile || !suggestion) return;
    const inOpenDraft = Boolean(state.draft && state.draft.id === profileId);
    if (inOpenDraft) {
      state.draft.ignoredSuggestions = core.normalizeSuggestionKeys([
        ...state.draft.ignoredSuggestions,
        core.suggestionKey(suggestion)
      ]);
      setDirty(true);
    } else {
      const next = core.createProfile({
        ...profile,
        ignoredSuggestions: [...profile.ignoredSuggestions, core.suggestionKey(suggestion)]
      });
      storeApi.setProfile(state.store, state.library, next);
      if (!persistStore("忽略建议保存失败")) return;
    }
    removeAuditSuggestion(profileId, suggestionId, "ignored");
    renderLibrary();
    renderAudit();
    if (state.draft && state.draft.id === profileId) renderProfileCheck();
    showToast(inOpenDraft
      ? "已加入未保存修改；保存档案后不会再次提示。"
      : "已忽略这条建议；以后重新检查时不会再次提示。", false, "notice");
  }

  async function applyAuditSuggestion(profileId, suggestionId, trigger) {
    const result = auditResultForProfile(profileId);
    const suggestion = result && result.suggestions.find((entry) => entry.id === suggestionId);
    const profile = profiles().find((entry) => entry.id === profileId);
    if (!suggestion || !profile) return;
    if (suggestion.kind === "danbooru") {
      await openProfile(profile);
      dom.danbooruQuery.value = suggestion.value;
      await searchDanbooru();
      return;
    }

    if (trigger) {
      trigger.disabled = true;
      trigger.textContent = "处理中…";
    }
    try {
      const epoch = state.libraryEpoch;
      const draft = state.draft;
      const inOpenDraft = Boolean(draft && draft.id === profileId);
      const avatarData = suggestion.kind === "avatar"
        ? suggestion.face?.dataUrl || await loadImageAsAvatar(suggestion.value) : "";
      if (epoch !== state.libraryEpoch || draft !== state.draft || !storedProfile(profileId)
          || !trigger?.isConnected) return;
      const next = core.createProfile(inOpenDraft ? collectDraftFromForm() : storedProfile(profileId));
      if (suggestion.kind === "folder") {
        const match = auditor.matchFolders(profiles(), state.folders).get(profileId);
        if (!match?.some(item => item.id === suggestionId) || next.folderIds.includes(suggestion.value)) {
          throw new Error("文件夹关联已变化，请重新检查。");
        }
        next.folderIds.push(suggestion.value);
        countCache.delete(profileId);
      } else if (suggestion.kind === "alias") {
        next.aliases = core.normalizeAliases([...next.aliases, suggestion.value]);
      } else if (suggestion.kind === "identity") {
        if (suggestion.value.platform === "x" && core.identityForPlatform(next, "x")) {
          throw new Error("已有 X 账号，请在档案中核对后修改。");
        }
        next.identities = core.normalizeIdentities([...next.identities, suggestion.value]);
      } else if (suggestion.kind === "avatar") {
        if (next.avatar) throw new Error("档案已有头像，未覆盖。");
        if (suggestion.face && !auditor.publicSources(next).some(s => s.profileUrl === suggestion.face.source)) {
          throw new Error("来源已变化，请重新检查。");
        }
        next.avatar = core.normalizeAvatar(suggestion.face || {
          type: "eagle-item", dataUrl: avatarData, itemId: suggestion.itemId, updatedAt: Date.now()
        });
      }
      if (inOpenDraft) {
        state.draft = next;
        setDirty(true);
      } else {
        storeApi.setProfile(state.store, state.library, next);
        if (!persistStore("补全建议保存失败")) {
          storeApi.setProfile(state.store, state.library, profile);
          throw new Error("补全建议保存失败，请重试。");
        }
      }
      removeAuditSuggestion(profileId, suggestionId, suggestion.kind);
      renderLibrary();
      renderAudit();
      if (state.draft && state.draft.id === profileId) {
        renderDrawer();
        renderProfileCheck();
        offerAvatar();
      }
      showToast(inOpenDraft
        ? `${suggestion.label}已加入未保存修改。`
        : `${suggestion.label}已写入档案。`);
    } catch (error) {
      showToast(error.message || "应用补全建议失败。", true);
      if (trigger) {
        trigger.disabled = false;
        trigger.textContent = suggestion.kind === "avatar" ? "使用" : "应用";
      }
    }
  }

  // 卡片上的「去采集」：切到采集板块并把检索式与目标文件夹填好。
  function harvestFromCard(profileId) {
    const profile = profiles().find((entry) => entry.id === profileId);
    if (!profile) return;
    setView("harvest");
    const tag = danbooruTagForProfile(profile);
    if (profile.primaryFolderId) dom.harvestFolder.value = profile.primaryFolderId;
    dom.harvestQuery.value = tag;
    setHarvestStatus(tag
      ? `已填入 ${profile.displayName} 的 Danbooru 标签「${tag}」，点「查找可采集作品」开始。`
      : `${profile.displayName} 还没有绑定 Danbooru 标签，请手动填写检索式（下载目标已切到该画师的文件夹）。`,
    !tag);
    dom.harvestQuery.focus();
  }

  function imageElementToAvatarDataUrl(image) {
    const size = 384;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
    try {
      return canvas.toDataURL("image/webp", 0.86);
    } catch (_) {
      return canvas.toDataURL("image/jpeg", 0.88);
    }
  }

  function loadImageAsAvatar(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        try {
          resolve(imageElementToAvatarDataUrl(image));
        } catch (error) {
          reject(error);
        }
      };
      image.onerror = () => reject(new Error("无法读取这张图片。"));
      image.src = source;
    });
  }

  function imageElementToCardBackgroundDataUrl(image) {
    const maxDimension = 1600;
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    try {
      return canvas.toDataURL("image/webp", 0.84);
    } catch (_) {
      return canvas.toDataURL("image/jpeg", 0.86);
    }
  }

  function loadImageAsCardBackground(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        try {
          resolve(imageElementToCardBackgroundDataUrl(image));
        } catch (error) {
          reject(error);
        }
      };
      image.onerror = () => reject(new Error("无法读取这张背景图片。"));
      image.src = source;
    });
  }

  async function cardBackgroundFromSelection() {
    const selected = await eagle.item.getSelected();
    if (selected.length !== 1) {
      showToast("请在 Eagle 中只选中一张图片作为卡片背景。", true);
      return;
    }
    const item = selected[0];
    const source = item.fileURL || item.thumbnailURL;
    if (!source) {
      showToast("无法读取当前选中图片。", true);
      return;
    }
    dom.cardBackgroundFromSelectionButton.disabled = true;
    try {
      const dataUrl = await loadImageAsCardBackground(source);
      state.draft.cardAppearance = core.normalizeCardAppearance({
        ...state.draft.cardAppearance,
        image: {
          type: "eagle-item",
          dataUrl,
          itemId: item.id,
          updatedAt: Date.now()
        }
      });
      renderCardAppearanceEditor();
      setDirty(true);
    } catch (error) {
      showToast(error.message || "卡片背景生成失败。", true);
    } finally {
      dom.cardBackgroundFromSelectionButton.disabled = false;
    }
  }

  async function cardBackgroundFromFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const objectUrl = URL.createObjectURL(file);
    try {
      const dataUrl = await loadImageAsCardBackground(objectUrl);
      state.draft.cardAppearance = core.normalizeCardAppearance({
        ...state.draft.cardAppearance,
        image: { type: "data", dataUrl, updatedAt: Date.now() }
      });
      renderCardAppearanceEditor();
      setDirty(true);
    } catch (error) {
      showToast(error.message || "卡片背景生成失败。", true);
    } finally {
      URL.revokeObjectURL(objectUrl);
      dom.cardBackgroundFileInput.value = "";
    }
  }

  function clearCardBackground() {
    state.draft.cardAppearance = core.normalizeCardAppearance({
      ...state.draft.cardAppearance,
      image: null
    });
    renderCardAppearanceEditor();
    loadCardPreviews([state.draft]);
    setDirty(true);
  }

  function resetCardComposition() {
    const image = core.normalizeCardAppearance(state.draft.cardAppearance).image;
    state.draft.cardAppearance = core.normalizeCardAppearance({ image });
    renderCardAppearanceEditor();
    setDirty(true);
  }

  function resetCardTheme() {
    state.themeDraft = core.normalizeCardTheme();
    paintGlobalCardTheme();
    setDirty(true);
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function beginCardDrag(event) {
    if (!state.draft || state.cardDrag || event.button !== 0 || state.cardEditorMode !== "background") return;
    if (event.target.closest(".avatar")) {
      setCardEditorMode("avatar");
      return;
    }
    const appearance = core.normalizeCardAppearance(state.draft.cardAppearance);
    state.cardDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: appearance.offsetX,
      offsetY: appearance.offsetY
    };
    dom.cardStylePreview.classList.add("is-dragging");
    dom.cardStylePreview.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function moveCardDrag(event) {
    const drag = state.cardDrag;
    if (!drag || drag.pointerId !== event.pointerId || !state.draft) return;
    // 位移百分比是相对作品窗自身的，所以用作品窗而不是整张卡来换算，
    // 否则画面只会跟着指针走一半。
    const frame = dom.cardStylePreview.querySelector(".artist-card__preview") || dom.cardStylePreview;
    const bounds = frame.getBoundingClientRect();
    const deltaX = (event.clientX - drag.startX) / Math.max(1, bounds.width) * 100;
    const deltaY = (event.clientY - drag.startY) / Math.max(1, bounds.height) * 100;
    state.draft.cardAppearance = core.normalizeCardAppearance({
      ...state.draft.cardAppearance,
      offsetX: clamp(drag.offsetX + deltaX, -100, 100),
      offsetY: clamp(drag.offsetY + deltaY, -100, 100)
    });
    paintCardAppearancePreview();
    setDirty(true);
  }

  function endCardDrag(event) {
    const drag = state.cardDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    state.cardDrag = null;
    dom.cardStylePreview.classList.remove("is-dragging");
    if (dom.cardStylePreview.hasPointerCapture(event.pointerId)) {
      dom.cardStylePreview.releasePointerCapture(event.pointerId);
    }
  }

  async function avatarFromSelection() {
    dismissAvatar();
    const ticket = avatarTicket;
    const selected = await eagle.item.getSelected();
    if (selected.length !== 1) {
      showToast("请在 Eagle 中只选中一张图片作为头像。", true);
      return;
    }
    const item = selected[0];
    const source = item.fileURL || item.thumbnailURL;
    if (!source) {
      showToast("无法读取当前选中图片。", true);
      return;
    }
    dom.avatarFromSelectionButton.disabled = true;
    try {
      const dataUrl = await loadImageAsAvatar(source);
      if (ticket !== avatarTicket || !state.draft) return;
      state.draft.avatar = core.normalizeAvatar({
        type: "eagle-item",
        dataUrl,
        itemId: item.id,
        updatedAt: Date.now()
      });
      renderCardAppearancePreview();
      setDirty(true);
    } catch (error) {
      showToast(error.message || "头像生成失败。", true);
    } finally {
      dom.avatarFromSelectionButton.disabled = false;
    }
  }

  let avatarTicket = 0;
  let offeredAvatar = null;
  const publicFaces = new Map();

  function dismissAvatar() {
    avatarTicket++;
    offeredAvatar = null;
    dom.avatarOffer.hidden = true;
    dom.avatarUse.hidden = dom.avatarCandidate.hidden = true;
    dom.avatarCandidate.removeAttribute("src");
  }

  async function findPublicFace(profile, valid) {
    for (const source of auditor.publicSources(profile)) {
      if (!valid()) break;
      try {
        const key = source.profileUrl;
        const cached = publicFaces.get(key);
        if (cached && cached.until > Date.now()) {
          if (cached.face) return cached.face;
          continue;
        }
        const url = await connectors.publicAvatar(source);
        if (!valid()) return null;
        const remote = typeof require === "function" ? await rawFetchImageAsDataUrl(url, true) : url;
        if (!remote) throw new Error("无法下载头像");
        const dataUrl = await loadImageAsAvatar(remote);
        const face = { type:"remote", url, dataUrl, source:key, label:source.label };
        publicFaces.set(key, {face, until: Date.now() + 1800000});
        return face;
      } catch (_) {
        publicFaces.set(source.profileUrl, {until: Date.now() + 60000});
      } finally {
        if (publicFaces.size > 100) publicFaces.delete(publicFaces.keys().next().value);
      }
    }
    return null;
  }

  async function offerAvatar() {
    dismissAvatar();
    const draft = state.draft;
    if (!draft || draft.avatar) return;
    const ticket = avatarTicket;
    const epoch = state.libraryEpoch;
    const valid = () => ticket === avatarTicket && epoch === state.libraryEpoch &&
      state.draft === draft && !draft.avatar && !dom.drawerLayer.hidden;
    const sources = auditor.publicSources(draft);
    dom.avatarOffer.hidden = false;
    dom.avatarMessage.textContent = sources.length ? "正在查找公开头像…" : "正在查找图库代表作…";
    let face = await findPublicFace(draft, valid);
    if (!valid()) return;
    if (!face && draft.folderIds.length) {
      try {
        const [item] = await eagle.item.get({folders:draft.folderIds, limit:1});
        const src = item?.thumbnailURL || item?.fileURL;
        if (src && valid()) face = { type:"eagle-item", itemId:item.id, dataUrl:await loadImageAsAvatar(src) };
      } catch (_) { /* 无代表图时保留手动入口 */ }
    }
    if (!valid()) return;
    const reason = sources.length ? "未能获取公开头像，可能需登录。" : "";
    if (!face) {
      dom.avatarMessage.textContent = reason + "暂无候选，可在编辑外观中手动设置。";
      return;
    }
    offeredAvatar = {draft, face, valid};
    dom.avatarMessage.textContent = face.source ? "公开头像 · " + face.source : reason + "可用图库代表作作为头像。";
    dom.avatarCandidate.src = face.dataUrl;
    dom.avatarCandidate.hidden = dom.avatarUse.hidden = false;
  }

  function useOfferedAvatar() {
    if (!offeredAvatar?.valid()) return dismissAvatar();
    const {draft, face} = offeredAvatar;
    if (face.source && !auditor.publicSources(draft).some(s => s.profileUrl === face.source)) return dismissAvatar();
    draft.avatar = core.normalizeAvatar(face);
    dismissAvatar();
    renderCardAppearancePreview();
    setDirty(true);
    showToast("头像已加入草稿，保存后生效。");
  }

  async function avatarFromSources() {
    if (!state.draft) return;
    const priority = { x: 0, weibo: 1, bilibili: 2, website: 3 };
    const sources = state.draft.identities
      .filter((identity) => identity.platform !== "danbooru" && identity.profileUrl)
      .sort((a, b) => (priority[a.platform] ?? 9) - (priority[b.platform] ?? 9));
    if (!sources.length) {
      dom.avatarSourceState.textContent = "没有可读取的已连接社交账号或公开主页。";
      return;
    }

    dismissAvatar();
    const draft = state.draft;
    const ticket = avatarTicket;
    const epoch = state.libraryEpoch;
    dom.avatarFromSourcesButton.disabled = true;
    dom.avatarFromSourcesButton.textContent = "正在读取…";
    dom.avatarSourceState.textContent = "正在依次检查已连接来源的公开头像元数据…";
    let lastError = null;
    try {
      for (const identity of sources) {
        try {
          const candidate = await connectors.resolveProfileAvatar(identity);
          const remoteData = await fetchImageAsDataUrl(candidate.url);
          if (!remoteData) throw new Error("头像图片无法下载。");
          const dataUrl = await loadImageAsAvatar(remoteData);
          if (ticket !== avatarTicket || draft !== state.draft || epoch !== state.libraryEpoch) return;
          state.draft.avatar = core.normalizeAvatar({
            type: "remote",
            dataUrl,
            url: candidate.url,
            updatedAt: Date.now()
          });
          renderCardAppearancePreview();
          setCardControlValues();
          setDirty(true);
          dom.avatarSourceState.textContent =
            `已从 ${identity.label || identity.platform || "来源"} 读取头像；保存档案后生效。`;
          return;
        } catch (error) {
          lastError = error;
        }
      }
      if (ticket !== avatarTicket || draft !== state.draft) return;
      dom.avatarSourceState.textContent = lastError?.message
        || "没有来源公开可用头像。X、微博登录页需要由 EagleDrop 读取。";
    } finally {
      dom.avatarFromSourcesButton.disabled = false;
      dom.avatarFromSourcesButton.textContent = "从已连接来源获取";
    }
  }

  async function avatarFromFile(file) {
    dismissAvatar();
    const ticket = avatarTicket;
    if (!file || !file.type.startsWith("image/")) return;
    const objectUrl = URL.createObjectURL(file);
    try {
      const dataUrl = await loadImageAsAvatar(objectUrl);
      if (ticket !== avatarTicket || !state.draft) return;
      state.draft.avatar = core.normalizeAvatar({ type: "data", dataUrl, updatedAt: Date.now() });
      renderCardAppearancePreview();
      setDirty(true);
    } catch (error) {
      showToast(error.message || "头像生成失败。", true);
    } finally {
      URL.revokeObjectURL(objectUrl);
      dom.avatarFileInput.value = "";
    }
  }

  async function deleteProfile() {
    if (!state.draft) return;
    const confirmed = window.confirm(
      `删除“${state.draft.displayName || "未命名画师"}”的 Library 档案？\n\nEagle 文件夹、素材和原生注释不会被删除。`
    );
    if (!confirmed) return;
    storeApi.removeProfile(state.store, state.library.path, state.draft.id);
    persistStore();
    state.dirty = false;
    renderAll();
    await closeDrawer();
    showToast("画师档案已删除，Eagle 内容未改动。");
  }

  function updateOne(profileId, updateId, mutate) {
    const profile = profiles().find((entry) => entry.id === profileId);
    if (!profile) return;
    profile.updates = profile.updates.map((entry) =>
      entry.id === updateId ? { ...entry, ...mutate(entry) } : entry
    );
    storeApi.setProfile(state.store, state.library, profile);
    persistStore();
    syncOpenDraftRuntime(profileId);
    renderAll();
  }

  async function saveUpdatesToEagle(profileId, updateIds, trigger, options) {
    const epoch = state.libraryEpoch;
    const origin = storeApi.libraryKey(state.library.path);
    const interrupted = () => new Error("资源库已切换，已停止保存。");
    const profile = profiles().find((entry) => entry.id === profileId);
    const config = options || {};
    const wanted = new Set(Array.isArray(updateIds) ? updateIds : [updateIds]);
    const updates = profile && profile.updates.filter((entry) => wanted.has(entry.id) && !entry.savedToEagle);
    if (!profile || !updates || !updates.length) return { saved: 0, existing: 0, failed: 0, total: 0 };
    const folderId = profile.primaryFolderId || profile.folderIds[0];
    if (!folderId) {
      showToast(`${profile.displayName || "这位创作者"}还没有关联可保存的 Eagle 文件夹。`, true);
      return { saved: 0, existing: 0, failed: updates.length, total: updates.length };
    }
    const danbooru = profile.identities.find((identity) => identity.platform === "danbooru");
    const previousText = trigger && trigger.textContent;
    if (trigger) {
      trigger.disabled = true;
      trigger.textContent = updates.length > 1 ? `正在保存 0 / ${updates.length}…` : "保存中…";
    }
    const outcome = { saved: 0, existing: 0, failed: 0, total: updates.length };
    try {
      const known = await knownIdsForFolder(folderId);
      let next = core.createProfile(profile);
      for (let index = 0; index < updates.length; index += 1) {
        if (epoch !== state.libraryEpoch) throw interrupted();
        let update = updates[index];
        if (trigger && updates.length > 1) trigger.textContent = `正在保存 ${index + 1} / ${updates.length}…`;
        try {
          update = await loadCompleteUpdate(update);
          next.updates = next.updates.map((entry) => entry.id === update.id ? update : entry);
        } catch (_) {
          // 原始简介属于保存载荷的一部分；网络失败时不能悄悄写入残缺注释。
          outcome.failed += 1;
          continue;
        }
        const candidate = harvest.candidateFromUpdate(
          update,
          (danbooru && danbooru.canonicalName) || profile.displayName
        );
        if (!candidate) {
          outcome.failed += 1;
          continue;
        }
        try {
          if (known.has(candidate.id)) {
            outcome.existing += 1;
          } else {
            const current = await eagle.library.info();
            if (epoch !== state.libraryEpoch || storeApi.libraryKey(current.path) !== origin) throw interrupted();
            const payload = harvest.buildEaglePayload(candidate, folderId);
            await eagle.item.addFromURL(payload.url, {
              name: payload.name,
              website: payload.website,
              annotation: payload.annotation,
              folders: payload.folders,
              tags: payload.tags
            });
            if (epoch !== state.libraryEpoch) throw interrupted();
            known.add(candidate.id);
            state.harvestDownloaded.add(candidate.id);
            outcome.saved += 1;
          }
          next.updates = next.updates.map((entry) => entry.id === update.id
            ? { ...entry, savedToEagle: true, seen: true }
            : entry);
        } catch (_) {
          outcome.failed += 1;
        }
      }
      if (epoch !== state.libraryEpoch) throw interrupted();
      if (outcome.saved || outcome.existing) {
        storeApi.setProfile(state.store, state.library, next);
        if (!persistStore("更新写入状态保存失败")) outcome.failed += outcome.saved + outcome.existing;
        syncOpenDraftRuntime(profileId);
      }
      if (config.render !== false) renderAll();
      if (config.toast !== false) {
        const detail = outcome.failed
          ? `已写入 ${outcome.saved} 项，已在库 ${outcome.existing} 项，失败 ${outcome.failed} 项。`
          : outcome.saved
            ? `已保存 ${outcome.saved} 项到“${folderById(folderId)?.name || profile.displayName}”。${outcome.existing ? `另有 ${outcome.existing} 项已在库中。` : ""}`
            : "所选作品已在对应文件夹中，收件箱状态已同步。";
        showToast(detail, Boolean(outcome.failed), outcome.failed ? "error" : "success", outcome.saved ? "stored" : "");
      }
      return outcome;
    } catch (error) {
      if (trigger && trigger.isConnected) {
        trigger.disabled = false;
        trigger.textContent = previousText || "保存到 Eagle";
      }
      showToast(error.message || "保存到 Eagle 失败。", true);
      return { ...outcome, failed: outcome.total };
    } finally {
      if (trigger && trigger.isConnected && !trigger.disabled) trigger.textContent = previousText || trigger.textContent;
    }
  }

  function saveUpdateToEagle(profileId, updateId, trigger) {
    return saveUpdatesToEagle(profileId, [updateId], trigger);
  }

  async function saveUpdateGroupToEagle(profileId, trigger) {
    const profile = storedProfile(profileId);
    if (!profile) return;
    const ids = profile.updates.filter((entry) => visibleUpdate(entry) && !entry.savedToEagle).map((entry) => entry.id);
    if (!ids.length) return;
    await saveUpdatesToEagle(profileId, ids, trigger);
  }

  async function saveAllUpdatesToEagle(trigger) {
    const epoch = state.libraryEpoch;
    const groups = profiles().map((profile) => ({
      profile,
      ids: profile.updates.filter((entry) => visibleUpdate(entry) && !entry.savedToEagle).map((entry) => entry.id)
    })).filter((entry) => entry.ids.length);
    const total = groups.reduce((sum, entry) => sum + entry.ids.length, 0);
    if (!total) return;
    if (!window.confirm(`将把 ${total} 项未入库作品保存到各自关联的 Eagle 文件夹。是否继续？`)) return;
    const previousText = trigger && trigger.textContent;
    if (trigger) {
      trigger.disabled = true;
      trigger.textContent = `正在保存 0 / ${total}…`;
    }
    const totalOutcome = { saved: 0, existing: 0, failed: 0, total };
    let completed = 0;
    try {
      for (const group of groups) {
        const result = await saveUpdatesToEagle(group.profile.id, group.ids, null, { render: false, toast: false });
        if (epoch !== state.libraryEpoch) return;
        totalOutcome.saved += result.saved;
        totalOutcome.existing += result.existing;
        totalOutcome.failed += result.failed;
        completed += group.ids.length;
        if (trigger) trigger.textContent = `正在保存 ${completed} / ${total}…`;
      }
      renderAll();
      showToast(totalOutcome.failed
        ? `批量保存完成：写入 ${totalOutcome.saved} 项，已在库 ${totalOutcome.existing} 项，失败 ${totalOutcome.failed} 项。`
        : `批量保存完成：写入 ${totalOutcome.saved} 项，已在库 ${totalOutcome.existing} 项。`,
      Boolean(totalOutcome.failed), totalOutcome.failed ? "error" : "success", totalOutcome.saved ? "stored" : "");
    } finally {
      if (trigger && trigger.isConnected) {
        trigger.disabled = false;
        trigger.textContent = previousText || "保存全部未入库";
      }
    }
  }

  function markAllRead() {
    for (const profile of profiles()) {
      if (!profile.updates.some((entry) => !entry.seen)) continue;
      profile.updates = profile.updates.map((entry) => ({ ...entry, seen: true }));
      storeApi.setProfile(state.store, state.library, profile);
    }
    persistStore();
    if (state.draft) syncOpenDraftRuntime(state.draft.id);
    renderAll();
    showToast("所有更新已标为已读。");
  }

  async function togglePin() {
    const next = dom.pinButton.getAttribute("aria-pressed") !== "true";
    await eagle.window.setAlwaysOnTop(next);
    dom.pinButton.setAttribute("aria-pressed", String(next));
    dom.pinButton.title = next ? "取消窗口置顶" : "窗口置顶";
  }

  // 无边框窗口的三个按钮。最大化状态也可能被系统改掉（双击拖动区、贴边吸附），
  // 所以图标不记在本地变量里，每次窗口尺寸变化都向 Eagle 问一遍。
  async function paintWindowState() {
    let maximized = false;
    try { maximized = Boolean(await eagle.window.isMaximized()); } catch (_) { /* 旧版 Eagle 没有这个接口时按未最大化显示 */ }
    document.body.classList.toggle("is-window-maximized", maximized);
    dom.windowMaximizeButton.title = maximized ? "还原" : "最大化";
    dom.windowMaximizeButton.setAttribute("aria-label", dom.windowMaximizeButton.title);
    return maximized;
  }

  async function toggleWindowMaximize() {
    const maximized = await paintWindowState();
    if (maximized) await eagle.window.unmaximize();
    else await eagle.window.maximize();
    await paintWindowState();
  }

  // toast 是所有面向用户的结果的统一出口，声音挂在这里，
  // 就不必在每个调用点各写一次、也不会漏掉新加的分支。
  // tone 只在"完成且有实质结果"时需要显式传 success。
  // ---- 吉祥物 ----
  // 心情由 mascot.moodFor 决定，这里只负责采集界面状态和把结果画上去。
  const mascotState = { flash: "", flashTimer: 0, lastActivity: Date.now(), lookFrame: 0, pointer: null };

  function mountMascots() {
    document.querySelectorAll("[data-mascot]").forEach((node) => {
      if (!node.querySelector(".mascot__svg")) node.insertAdjacentHTML("afterbegin", mascot.markup());
    });
  }

  function refreshMascot() {
    const pending = Number(dom.navUnreadCount.textContent) || 0;
    // 「忙」直接读界面上已有的进行中标记，不另外维护一份计数 —— 两份状态迟早会对不上。
    const busy = Boolean(document.querySelector(
      ".artist-card.is-checking, .background-service.is-running"));
    const mood = mascot.moodFor({
      flash: mascotState.flash, filing: !dom.harvestCancelButton.hidden, busy, pending,
      idleMs: Date.now() - mascotState.lastActivity
    });
    if (dom.mascotButton.dataset.mood !== mood) dom.mascotButton.dataset.mood = mood;
    const line = mascot.lineFor(mood, pending);
    if (dom.mascotBubble.textContent !== line) dom.mascotBubble.textContent = line;
    dom.mascotButton.title = pending > 0 ? "去看待处理" : "墨团";
  }

  // 一次性的反应（完成、出错）：换上表情并把话说出来，过一会儿回到常态。
  function flashMascot(mood) {
    if (!mood) return;
    mascotState.flash = mood;
    mascotState.lastActivity = Date.now();
    dom.mascotButton.classList.add("is-saying");
    refreshMascot();
    window.clearTimeout(mascotState.flashTimer);
    mascotState.flashTimer = window.setTimeout(() => {
      mascotState.flash = "";
      dom.mascotButton.classList.remove("is-saying");
      refreshMascot();
    }, 2600);
  }


  function bindMascot() {
    mountMascots();
    dom.mascotButton.addEventListener("click", () => {
      sound.play("tap");
      if ((Number(dom.navUnreadCount.textContent) || 0) > 0 && state.view !== "updates") setView("updates");
    });
    const wake = () => {
      const wasAsleep = dom.mascotButton.dataset.mood === "sleepy";
      mascotState.lastActivity = Date.now();
      if (wasAsleep) refreshMascot();
    };
    window.addEventListener("keydown", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("wheel", wake, { passive: true });
    const track = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const pupils = dom.mascotButton.querySelector(".mascot__face");
    // 眼睛跟着指针走。指针事件很密，合并到每帧一次再写样式。
    window.addEventListener("pointermove", (event) => {
      wake();
      if (!track.matches) return;
      mascotState.pointer = event;
      if (mascotState.lookFrame) return;
      mascotState.lookFrame = requestAnimationFrame(() => {
        mascotState.lookFrame = 0;
        const bounds = dom.mascotButton.getBoundingClientRect();
        const look = mascot.lookOffset(
          mascotState.pointer.clientX - (bounds.left + bounds.width / 2),
          mascotState.pointer.clientY - (bounds.top + bounds.height * 0.4),
          6);
        pupils.style.transform = `translate(${look.x}px, ${look.y}px)`;
      });
    });
    refreshMascot();
    window.setInterval(refreshMascot, 1500);
  }

  function showToast(message, isError, tone, reaction) {
    flashMascot(isError ? "oops" : reaction || (tone === "success" ? "happy" : ""));
    sound.play(tone || (isError ? "error" : "notice"));
    window.clearTimeout(state.toastTimer);
    dom.toast.hidden = false;
    dom.toast.classList.remove("is-hiding");
    dom.toast.classList.toggle("is-error", Boolean(isError));
    dom.toast.textContent = message;
    state.toastTimer = window.setTimeout(hideToast, 2900);
  }

  // ---- 搜索框清空：文字上浮溶解 ----

  function paintSearchClear() {
    if (!state.searchClearing) dom.searchClear.hidden = !dom.searchInput.value;
  }

  // 把镜像层切成每词一个 <span> 再逐个量位置。
  // 只有量过才知道每道光落在哪、该多宽 —— 这正是它写不成静态 @keyframes 的原因。
  function measureSearchWords(text) {
    dom.searchMirror.innerHTML = dissolve.splitWords(text)
      .map((word) => `<span>${core.escapeHtml(word)}</span>`).join("");
    const base = dom.searchMirror.getBoundingClientRect();
    return Array.from(dom.searchMirror.children).map((node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left - base.left, width: rect.width, height: rect.height };
    });
  }

  function clearSearchWithDissolve() {
    const text = dom.searchInput.value;
    if (!text || state.searchClearing) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dom.searchInput.value = "";
      paintSearchClear();
      renderLibrary();
      return;
    }

    state.searchClearing = true;
    // .global-search 是没有 id 的 <label>，dom 表按 id 绑定，取不到它
    const field = dom.searchInput.closest(".global-search");
    const words = measureSearchWords(text);
    field.classList.add("is-clearing");
    dom.searchClear.hidden = true;

    let cleared = false;
    const started = performance.now();
    const step = (now) => {
      const f = dissolve.frame(now - started);
      dom.searchMirror.style.transform = `translateY(${f.mirrorY.toFixed(2)}px)`;
      dom.searchMirror.style.opacity = f.mirrorOpacity.toFixed(3);
      dom.searchMirror.style.filter = `blur(${f.mirrorBlur.toFixed(2)}px)`;
      dom.searchGlow.style.opacity = f.glowOpacity.toFixed(3);
      dom.searchGlow.style.background = dissolve.glowBackground(words, f.glowOpacity);

      // 文字飞完就真正清空，不等光散尽 —— 否则字都看不见了却还不能输入。
      if (!cleared && f.textGone) {
        cleared = true;
        dom.searchInput.value = "";
        renderLibrary();
      }
      if (!f.done) {
        requestAnimationFrame(step);
        return;
      }
      field.classList.remove("is-clearing");
      dom.searchMirror.removeAttribute("style");
      dom.searchMirror.textContent = "";
      dom.searchGlow.removeAttribute("style");
      state.searchClearing = false;
      paintSearchClear();
    };
    requestAnimationFrame(step);
  }

  function paintSoundButton() {
    const on = sound.getPrefs().enabled;
    dom.soundButton.classList.toggle("is-muted", !on);
    dom.soundButton.setAttribute("aria-pressed", String(on));
    dom.soundButton.title = on ? "操作音效：已开启" : "操作音效：已关闭";
    if (dom.settingsSoundEnabled) dom.settingsSoundEnabled.checked = on;
  }

  function setSoundEnabled(enabled, preview) {
    const next = sound.setPrefs({ ...sound.getPrefs(), enabled: Boolean(enabled) });
    paintSoundButton();
    if (preview && next.enabled) sound.play("success");
  }

  function hideToast() {
    window.clearTimeout(state.toastTimer);
    dom.toast.classList.add("is-hiding");
    window.setTimeout(() => { dom.toast.hidden = true; }, 190);
  }

  function bindEvents() {
    dom.unreadOnly.onclick = () => {
      state.unreadOnly = !state.unreadOnly;
      dom.unreadOnly.setAttribute("aria-pressed", String(state.unreadOnly));
      renderUpdates();
    };
    for (const [button, panel] of [[dom.queueToggle, dom.queuePanel], [dom.rangeToggle, dom.rangePanel]]) {
      button.onclick = () => setFold(button, panel, !panel.classList.contains("is-open"));
    }
    dom.jumpQueue.onclick = () => {
      setFold(dom.queueToggle, dom.queuePanel, true);
      dom.queueToggle.focus({preventScroll:true});
      dom.harvestQueueSection.scrollIntoView({block:"start"});
    };
    dom.harvestQueueList.addEventListener("error", event => {
      if (event.target.tagName === "IMG") event.target.parentElement.textContent = "↓";
    }, true);
    dom.queueFilter.onchange = () => renderHarvestQueue();
    const summarizeRange = () => {
      dom.rangeSummary.textContent = [`每批 ${dom.harvestLimit.value || 40}`,
        `评分 ≥ ${dom.harvestMinScore.value || 0}`, dom.harvestRating.value || "不限分级",
        dom.harvestExclude.value.trim() && `排除 ${dom.harvestExclude.value.trim().split(/[,，\s]+/).length} 个标签`].filter(Boolean).join(" · ");
    };
    dom.rangePanel.addEventListener("input", summarizeRange);
    summarizeRange();
    dom.profileForm.querySelector(".artist-jumps").onclick = event => {
      const jump = event.target.closest("[data-jump]");
      if (!jump) return;
      const target = document.getElementById(jump.dataset.jump);
      target.closest(".drawer-section").scrollIntoView({block:"start", behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
      if (target.matches("h3")) target.tabIndex = -1;
      target.focus({preventScroll:true});
    };
    paintSoundButton();
    // 提示条必须能主动关掉：它会盖住右下角的卡片，等 2.9 秒很难受。
    dom.toast.addEventListener("click", hideToast);
    dom.soundButton.addEventListener("click", () => {
      setSoundEnabled(!sound.getPrefs().enabled, true);
    });
    dom.settingsSoundEnabled.addEventListener("change", () =>
      setSoundEnabled(dom.settingsSoundEnabled.checked, true));
    document.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button, .nav-item, .filter-item, .source-chip--link, [role=button]")) {
        sound.play("tap");
      }
    }, true);
    dom.addCurrentFolderButton.addEventListener("click", addCurrentFolder);
    dom.pickFolderButton.addEventListener("click", openFolderPicker);
    dom.closePickerButton.addEventListener("click", closeFolderPicker);
    dom.folderPickerLayer.addEventListener("click", (event) => {
      if (event.target.classList.contains("picker-scrim")) closeFolderPicker();
    });
    dom.folderQuery.addEventListener("input", () => {
      state.pickerIndex = 0;
      renderPicker();
    });
    dom.onlyUnprofiled.addEventListener("change", () => {
      state.pickerIndex = 0;
      renderPicker();
    });
    dom.folderQuery.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") { event.preventDefault(); movePicker(1); }
      else if (event.key === "ArrowUp") { event.preventDefault(); movePicker(-1); }
      else if (event.key === "Enter") { event.preventDefault(); choosePickerRow(state.pickerIndex); }
    });
    dom.folderResults.addEventListener("change", (event) => {
      const box = event.target.closest("[data-picker-check]");
      if (!box) return;
      if (box.checked) state.pickerChecked.add(box.dataset.pickerCheck);
      else state.pickerChecked.delete(box.dataset.pickerCheck);
      renderPicker();
    });
    dom.pickerConfirm.addEventListener("click", createProfilesForChecked);
    dom.folderResults.addEventListener("click", (event) => {
      // 只认打开按钮：勾选框也在行内，不限定的话勾一下就直接建档了
      const row = event.target.closest(".picker-row__open");
      if (row) choosePickerRow(Number(row.dataset.pickerIndex));
    });
    dom.refreshButton.addEventListener("click", loadContext);
    dom.libraryColumnCount.addEventListener("change", () => {
      applyLibraryView({ ...libraryViewPrefs(), columns: Number(dom.libraryColumnCount.value) });
    });
    dom.libraryCardWidth.addEventListener("input", () => {
      applyLibraryView({ ...libraryViewPrefs(), width: Number(dom.libraryCardWidth.value) });
    });
    dom.displaySettingsResetButton.addEventListener("click", () => {
      applyLibraryView({ columns: 0, width: 238 });
    });
    dom.pinButton.addEventListener("click", togglePin);
    dom.windowMinimizeButton.addEventListener("click", () => eagle.window.minimize());
    dom.windowMaximizeButton.addEventListener("click", toggleWindowMaximize);
    // 与系统关闭按钮走同一条路：serviceMode 下 Eagle 只是把窗口藏起来，后台检查不受影响。
    dom.windowCloseButton.addEventListener("click", () => window.close());
    let windowStateTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(windowStateTimer);
      windowStateTimer = window.setTimeout(paintWindowState, 120);
    });
    paintWindowState();
    bindMascot();
    dom.searchInput.addEventListener("input", () => {
      cancelAudit();
      paintSearchClear();
      state.auditResults = [];
      setAuditStatus("");
      renderLibrary();
      renderAudit();
    });
    dom.searchClear.addEventListener("click", (event) => {
      // 搜索框是 <label>，点子元素会把焦点交给 input —— 这里不需要
      event.preventDefault();
      clearSearchWithDissolve();
    });
    paintSearchClear();
    document.querySelectorAll(".primary-nav, .secondary-nav").forEach((navigation) => {
      navigation.addEventListener("click", (event) => {
        const button = event.target.closest("[data-view]");
        if (button) setView(button.dataset.view);
      });
    });
    document.querySelector(".filter-list").addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      state.filter = button.dataset.filter;
      cancelAudit();
      document.querySelectorAll("[data-filter]").forEach((entry) => {
        entry.classList.toggle("is-active", entry === button);
      });
      state.auditResults = [];
      setAuditStatus("");
      renderLibrary();
      renderAudit();
    });
    dom.artistGrid.addEventListener("click", async (event) => {
      // 来源标签与左下角设置是卡片中的两个局部动作，必须先拦下。
      const link = event.target.closest("[data-open-link]");
      if (link) {
        event.preventDefault();
        event.stopPropagation();
        await eagle.shell.openExternal(link.dataset.openLink);
        return;
      }
      const settings = event.target.closest("[data-edit-profile-id]");
      if (settings) {
        event.preventDefault();
        event.stopPropagation();
        await openProfileById(settings.dataset.editProfileId);
        return;
      }
      const harvestTo = event.target.closest("[data-harvest-id]");
      if (harvestTo) {
        event.preventDefault();
        event.stopPropagation();
        harvestFromCard(harvestTo.dataset.harvestId);
        return;
      }
      const check = event.target.closest("[data-check-updates-id]");
      if (check) {
        event.preventDefault();
        event.stopPropagation();
        await checkProfileUpdatesFromCard(check.dataset.checkUpdatesId);
        return;
      }
      // 必须先于卡片的「打开文件夹」拦下，否则点一下就跳去 Eagle 了
      const more = event.target.closest("[data-toggle-sources]");
      if (more) {
        event.preventDefault();
        event.stopPropagation();
        toggleSourceChips(more);
        return;
      }
      const card = event.target.closest("[data-open-folder]");
      if (card) await openProfileFolder(card.dataset.openFolder);
    });
    // 点到别处、按 Esc 都收起。用捕获阶段，免得被卡片自身的处理抢先。
    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-toggle-sources]")) collapseAllSourceChips();
    }, true);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") collapseAllSourceChips();
    });
    dom.artistGrid.addEventListener("keydown", async (event) => {
      if (!["Enter", " "].includes(event.key)) return;
      const card = event.target.closest("[data-open-folder]");
      if (!card || event.target !== card) return;
      event.preventDefault();
      await openProfileFolder(card.dataset.openFolder);
    });
    dom.closeDrawerButton.addEventListener("click", closeDrawer);
    dom.profileForm.addEventListener("submit", saveProfile);
    dom.linkedFolders.onclick = event => {
      const id = event.target.closest("[data-unlink-folder]")?.dataset.unlinkFolder;
      if (!id || !state.draft || id === state.draft.primaryFolderId) return;
      if (!window.confirm("仅解除此文件夹与画师的关联，不移动作品。保存档案后生效。")) return;
      state.draft.folderIds = state.draft.folderIds.filter(value => value !== id);
      renderOverview();
      setDirty(true);
    };
    dom.profileForm.addEventListener("input", (event) => {
      if (event.target === dom.aliasInput || event.target === dom.danbooruQuery || event.target === dom.xProfileUrl) return;
      if (event.target === dom.displayName) {
        state.draft.displayName = event.target.value;
        dom.drawerTitle.textContent = event.target.value || "新建画师档案";
        renderCardAppearancePreview();
      }
      setDirty(true);
    });
    dom.openFolderButton.addEventListener("click", () => {
      if (state.draft) openProfileFolder(state.draft.id);
    });
    dom.addAliasButton.addEventListener("click", addAlias);
    dom.aliasInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        addAlias();
      }
    });
    dom.aliasList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-alias]");
      if (!button) return;
      state.draft.aliases.splice(Number(button.dataset.removeAlias), 1);
      renderAliases();
      renderCardAppearancePreview();
      setDirty(true);
    });
    dom.addLinkButton.addEventListener("click", addLink);
    dom.linkList.addEventListener("click", (event) => {
      const row = event.target.closest(".link-row");
      if (!row || !event.target.closest(".remove-link")) return;
      syncGenericLinksFromDom();
      const generic = genericIdentities();
      generic.splice(Number(row.dataset.linkIndex), 1);
      const special = state.draft.identities.filter((identity) => ["x", "danbooru"].includes(identity.platform));
      state.draft.identities = [...special, ...generic];
      renderLinks();
      renderCardAppearancePreview();
      setDirty(true);
    });
    dom.connectXButton.addEventListener("click", connectX);
    dom.searchDanbooruButton.addEventListener("click", searchDanbooru);
    dom.danbooruQuery.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        searchDanbooru();
      }
    });
    dom.danbooruResults.addEventListener("click", (event) => {
      const button = event.target.closest("[data-danbooru-candidate]");
      if (button) bindDanbooru(Number(button.dataset.danbooruCandidate));
    });
    dom.profileForm.addEventListener("click", async (event) => {
      const remove = event.target.closest("[data-remove-identity]");
      if (remove) removeIdentity(remove.dataset.removeIdentity);
      const open = event.target.closest("[data-open-identity]");
      if (open) {
        const identity = core.identityForPlatform(state.draft, open.dataset.openIdentity);
        if (identity && identity.profileUrl) await eagle.shell.openExternal(identity.profileUrl);
      }
      if (event.target.closest("[data-check-danbooru]")) checkDanbooru();
    });
    dom.profileCheckButton.addEventListener("click", () => {
      if (state.draft) runProfileCheck(state.draft.id);
    });
    dom.profileCheckRetryButton.addEventListener("click", () => {
      if (state.draft) runProfileCheck(state.draft.id);
    });
    dom.profileCheckResults.addEventListener("click", async (event) => {
      const apply = event.target.closest("[data-audit-suggestion]");
      if (apply) {
        await applyAuditSuggestion(apply.dataset.auditProfile, apply.dataset.auditSuggestion, apply);
        return;
      }
      const ignore = event.target.closest("[data-ignore-audit-suggestion]");
      if (ignore) {
        await ignoreAuditSuggestion(ignore.dataset.ignoreAuditProfile, ignore.dataset.ignoreAuditSuggestion);
      }
    });
    dom.avatarUse.onclick = useOfferedAvatar;
    dom.avatarDismiss.onclick = dismissAvatar;
    dom.enrichRun.onclick = () => {
      if (!state.auditRunning) return runGalleryAudit();
      cancelAudit();
      setAuditStatus("已停止，保留已完成的结果。");
      renderAudit();
    };
    dom.avatarFromSelectionButton.addEventListener("click", avatarFromSelection);
    dom.avatarFromFileButton.addEventListener("click", () => dom.avatarFileInput.click());
    dom.avatarFromSourcesButton.addEventListener("click", avatarFromSources);
    dom.avatarFileInput.addEventListener("change", () => avatarFromFile(dom.avatarFileInput.files[0]));
    dom.avatarClearButton.addEventListener("click", () => {
      dismissAvatar();
      state.draft.avatar = null;
      renderCardAppearancePreview();
      setDirty(true);
    });
    for (const control of [dom.cardZoom, dom.cardPositionX, dom.cardPositionY]) {
      control.addEventListener("input", updateCardAppearanceFromControls);
    }
    for (const control of [
      dom.cardImageOpacity, dom.gradientStopColor,
      dom.gradientStopOpacity, dom.gradientStopPosition
    ]) control.addEventListener("input", updateCardThemeFromControls);
    document.querySelector(".card-layer-switch").addEventListener("click", (event) => {
      const button = event.target.closest("[data-card-editor-mode]");
      if (button) setCardEditorMode(button.dataset.cardEditorMode);
    });
    document.querySelector(".fit-mode-switch").addEventListener("click", (event) => {
      const button = event.target.closest("[data-fit-mode]");
      if (!button) return;
      state.draft.cardAppearance = core.normalizeCardAppearance({
        ...state.draft.cardAppearance,
        fitMode: button.dataset.fitMode,
        zoom: button.dataset.fitMode === "free"
          ? Math.max(1, state.draft.cardAppearance.zoom || 1)
          : 1
      });
      paintCardAppearancePreview();
      setDirty(true);
    });
    document.querySelector(".direction-grid").addEventListener("click", (event) => {
      const button = event.target.closest("[data-gradient-angle]");
      if (!button) return;
      state.themeDraft = core.normalizeCardTheme({
        ...state.themeDraft,
        gradientAngle: Number(button.dataset.gradientAngle)
      });
      paintGlobalCardTheme();
      setDirty(true);
    });
    dom.gradientStopTrack.addEventListener("click", (event) => {
      const stop = event.target.closest("[data-gradient-stop]");
      if (!stop) return;
      state.gradientStopIndex = Number(stop.dataset.gradientStop);
      renderGradientEditor();
    });
    dom.gradientStopTrack.addEventListener("pointerdown", beginGradientStopDrag);
    dom.gradientStopTrack.addEventListener("pointermove", moveGradientStopDrag);
    dom.gradientStopTrack.addEventListener("pointerup", endGradientStopDrag);
    dom.gradientStopTrack.addEventListener("pointercancel", endGradientStopDrag);
    dom.cardBackgroundFromSelectionButton.addEventListener("click", cardBackgroundFromSelection);
    dom.cardBackgroundFromFileButton.addEventListener("click", () => dom.cardBackgroundFileInput.click());
    dom.cardBackgroundFileInput.addEventListener("change", () =>
      cardBackgroundFromFile(dom.cardBackgroundFileInput.files[0]));
    dom.cardBackgroundClearButton.addEventListener("click", clearCardBackground);
    dom.cardCompositionResetButton.addEventListener("click", resetCardComposition);
    dom.cardThemeResetButton.addEventListener("click", resetCardTheme);
    dom.cardStyleToggle.addEventListener("click", () => setCardEditorOpen(!state.cardEditorOpen));
    dom.cardStylePreview.addEventListener("pointerdown", beginCardDrag);
    dom.cardStylePreview.addEventListener("pointermove", moveCardDrag);
    dom.cardStylePreview.addEventListener("pointerup", endCardDrag);
    dom.cardStylePreview.addEventListener("pointercancel", endCardDrag);
    dom.cardStylePreview.addEventListener("wheel", zoomCardWithWheel, { passive: false });
    dom.cardStylePreview.addEventListener("click", (event) => {
      if (event.target.closest(".avatar")) setCardEditorMode("avatar");
    });
    dom.deleteButton.addEventListener("click", deleteProfile);
    dom.updateGrid.addEventListener("click", async (event) => {
      // 展开必须先于其它判断：面板里的按钮都在卡片内部，
      // 顺序反了会导致点开一张卡就顺手触发了里面的动作。
      const toggle = event.target.closest("[data-toggle-update]");
      if (toggle) {
        openUpdateDetail(toggle.dataset.profileId, toggle.dataset.toggleUpdate);
        return;
      }
      const groupToggle = event.target.closest("[data-toggle-update-group]");
      if (groupToggle) {
        toggleUpdateGroup(groupToggle.dataset.toggleUpdateGroup);
        return;
      }
      const groupSave = event.target.closest("[data-save-update-group]");
      if (groupSave) {
        await saveUpdateGroupToEagle(groupSave.dataset.saveUpdateGroup, groupSave);
        return;
      }
      const save = event.target.closest("[data-save-update]");
      if (save) {
        await saveUpdateToEagle(save.dataset.profileId, save.dataset.saveUpdate, save);
        return;
      }
      const open = event.target.closest("[data-open-update]");
      if (open && open.dataset.openUpdate) {
        await eagle.shell.openExternal(open.dataset.openUpdate);
        return;
      }
      const mark = event.target.closest("[data-mark-update]");
      if (mark) {
        const profile = profiles().find((entry) => entry.id === mark.dataset.profileId);
        const update = profile && profile.updates.find((entry) => entry.id === mark.dataset.markUpdate);
        if (update) updateOne(profile.id, update.id, () => ({ seen: !update.seen }));
        return;
      }
      const edit = event.target.closest("[data-edit-profile]");
      if (edit) openProfileById(edit.dataset.profileId);
    });
    // 与采集面板同一套：直连失败回落 Node 抓取，加载成功前不露出破图图标。
    // error 与 load 都不冒泡，必须用捕获阶段。
    dom.updateGrid.addEventListener("error", (event) => {
      if (event.target && event.target.tagName === "IMG") recoverPreviewImage(event.target);
    }, true);
    dom.updateGrid.addEventListener("load", (event) => {
      if (event.target && event.target.tagName === "IMG") {
        event.target.closest(".update-card__image")?.classList.add("is-loaded");
      }
    }, true);
    dom.closeUpdateDetailButton.addEventListener("click", closeUpdateDetail);
    dom.updateDetailLayer.addEventListener("click", async (event) => {
      if (event.target.classList.contains("update-detail-layer__backdrop")) {
        closeUpdateDetail();
        return;
      }
      const retry = event.target.closest("[data-retry-update-detail]");
      if (retry && state.activeUpdateDetail) {
        state.detailError = "";
        await hydrateUpdateDetail(state.activeUpdateDetail.profileId, state.activeUpdateDetail.updateId);
        return;
      }
      const save = event.target.closest("[data-save-update]");
      if (save) {
        await saveUpdateToEagle(save.dataset.profileId, save.dataset.saveUpdate, save);
        renderUpdateDetail();
        return;
      }
      const open = event.target.closest("[data-open-update]");
      if (open && open.dataset.openUpdate) {
        await eagle.shell.openExternal(open.dataset.openUpdate);
        return;
      }
      const mark = event.target.closest("[data-mark-update]");
      if (mark) {
        const current = findUpdate(mark.dataset.profileId, mark.dataset.markUpdate);
        if (current) {
          await updateOne(current.profile.id, current.update.id, () => ({ seen: !current.update.seen }));
          renderUpdateDetail();
        }
        return;
      }
      const edit = event.target.closest("[data-edit-profile]");
      if (edit) {
        closeUpdateDetail();
        await openProfileById(edit.dataset.profileId);
      }
    });
    dom.updateDetailLayer.addEventListener("error", (event) => {
      if (event.target && event.target.tagName === "IMG") recoverPreviewImage(event.target);
    }, true);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !dom.updateDetailLayer.hidden) closeUpdateDetail();
    });
    dom.markAllReadButton.addEventListener("click", markAllRead);
    dom.saveAllUpdatesButton.addEventListener("click", () => saveAllUpdatesToEagle(dom.saveAllUpdatesButton));
    dom.updatesGroupedButton.addEventListener("click", () => setUpdateView("grouped"));
    dom.updatesFlatButton.addEventListener("click", () => setUpdateView("flat"));
    dom.backgroundUpdateEnabled.addEventListener("change", () =>
      setBackgroundUpdatesEnabled(dom.backgroundUpdateEnabled.checked));
    dom.backgroundUpdateInterval.addEventListener("change", () =>
      setBackgroundUpdatesInterval(Number(dom.backgroundUpdateInterval.value)));
    dom.backgroundUpdateRunNow.addEventListener("click", () =>
      runBackgroundUpdates({ manual: true }));
    dom.auditRunButton.addEventListener("click", () => {
      dom.auditRunButton.closest("details").open = false;
      dom.enrichRun.scrollIntoView({block:"center"});
      runGalleryAudit();
    });
    dom.auditGrid.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-audit-suggestion]");
      if (button) {
        await applyAuditSuggestion(
          button.dataset.auditProfile,
          button.dataset.auditSuggestion,
          button
        );
        return;
      }
      const ignore = event.target.closest("[data-ignore-audit-suggestion]");
      if (ignore) {
        await ignoreAuditSuggestion(ignore.dataset.ignoreAuditProfile, ignore.dataset.ignoreAuditSuggestion);
      }
    });

    // ---- 作品采集 ----
    dom.harvestSearchButton.addEventListener("click", searchHarvestCandidates);
    dom.harvestQuery.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        searchHarvestCandidates();
      }
    });
    dom.harvestArtistPreset.addEventListener("change", () => {
      const profile = profiles().find((entry) => entry.id === dom.harvestArtistPreset.value);
      if (!profile) return;
      // 这个下拉框的本职是填**检索式**，切换下载文件夹只是顺带。
      // 拿不到标签时必须说清楚，否则用户只看到文件夹变了，
      // 会以为这个控件是用来选文件夹的。
      const tag = danbooruTagForProfile(profile);
      if (profile.primaryFolderId) dom.harvestFolder.value = profile.primaryFolderId;
      if (tag) {
        dom.harvestQuery.value = tag;
        setHarvestStatus(`已填入 ${profile.displayName} 的 Danbooru 标签「${tag}」，下载目标同时切到该画师的文件夹。`);
      } else {
        dom.harvestQuery.focus();
        setHarvestStatus(`${profile.displayName} 还没有绑定 Danbooru 标签，检索式无法自动填入`
          + `（下载目标已切到该画师的文件夹）。可在画师档案里绑定 Danbooru，或手动填写标签。`, true);
      }
    });
    dom.harvestDiagnoseButton.addEventListener("click", runHarvestDiagnosis);
    dom.harvestDiagnosisClose.addEventListener("click", () => { dom.harvestDiagnosis.hidden = true; });
    for (const input of [dom.harvestConcurrency, dom.harvestDelay]) {
      input.addEventListener("change", () => {
        const prefs = {
          concurrency: Number(dom.harvestConcurrency.value) || 1,
          delayMs: Number(dom.harvestDelay.value) || 0
        };
        saveHarvestPrefs(prefs);
        if (state.harvestQueue) state.harvestQueue.configure(prefs);
      });
    }
    // 用捕获阶段接住 img 的 error（error 不冒泡），
    // 避免用内联 onerror —— 那个更容易被 CSP 拦掉。
    dom.harvestGrid.addEventListener("error", (event) => {
      if (event.target && event.target.tagName === "IMG") recoverPreviewImage(event.target);
    }, true);
    dom.harvestGrid.addEventListener("click", (event) => {
      // 保存按钮压在缩略图上，必须先于放大判断
      const save = event.target.closest("[data-save-id]");
      if (save) { saveSingleHarvest(save.dataset.saveId); return; }
      const zoom = event.target.closest("[data-zoom-id]");
      if (zoom) { openLightbox(zoom.dataset.zoomId, zoom); return; }
      // 信息区也能切换勾选，省得每次都去够左上角那个小方框
      const pick = event.target.closest("[data-pick-id]");
      if (pick) toggleHarvestPick(pick.dataset.pickId);
    });
    // 图片加载成功前 <img> 是隐藏的，成功后才淡入 ——
    // 否则加载/重试期间会露出浏览器自带的破图图标。load 不冒泡，用捕获。
    dom.harvestGrid.addEventListener("load", (event) => {
      if (event.target && event.target.tagName === "IMG") {
        event.target.closest(".harvest-card__thumb")?.classList.add("is-loaded");
      }
    }, true);
    dom.lightboxImage.addEventListener("error", () => recoverPreviewImage(dom.lightboxImage));
    dom.lightboxDismiss.addEventListener("click", closeLightbox);
    dom.harvestLightbox.addEventListener("click", async (event) => {
      if (event.target.classList.contains("update-detail-layer__backdrop")) closeLightbox();
      const retry = event.target.closest("[data-retry-harvest-detail]");
      if (retry) {
        const entry = state.harvestCandidates[state.lightboxIndex];
        if (entry) await hydrateHarvestDetail(entry.id);
      }
    });
    dom.lightboxPrev.addEventListener("click", () => moveLightbox(-1));
    dom.lightboxNext.addEventListener("click", () => moveLightbox(1));
    dom.lightboxPick.addEventListener("click", toggleLightboxPick);
    dom.lightboxSave.addEventListener("click", () => {
      const entry = state.harvestCandidates[state.lightboxIndex];
      if (entry) saveSingleHarvest(entry.id);
    });
    dom.lightboxOpen.addEventListener("click", () => {
      const entry = state.harvestCandidates[state.lightboxIndex];
      if (entry) eagle.shell.openExternal(entry.pageUrl);
    });
    dom.lightboxSource.addEventListener("click", () => {
      const entry = state.harvestCandidates[state.lightboxIndex];
      if (entry && entry.sourceUrl) eagle.shell.openExternal(entry.sourceUrl);
    });
    document.addEventListener("keydown", (event) => {
      if (dom.harvestLightbox.hidden) return;
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowLeft") moveLightbox(-1);
      else if (event.key === "ArrowRight") moveLightbox(1);
      else if (event.key === " ") { event.preventDefault(); toggleLightboxPick(); }
    });
    dom.harvestGrid.addEventListener("change", (event) => {
      const box = event.target.closest("[data-candidate-id]");
      if (!box) return;
      toggleHarvestPick(box.dataset.candidateId);
    });
    // 滚到底自动续拉。rootMargin 提前 400px 触发，滚动不至于停顿。
    new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMoreHarvest();
    }, { root: document.querySelector(".content"), rootMargin: "400px" }).observe(dom.harvestSentinel);
    dom.harvestZoom.addEventListener("input", () => {
      applyHarvestView({ ...harvestView(), size: Number(dom.harvestZoom.value) });
    });
    dom.harvestQuality.addEventListener("change", () => {
      applyHarvestView({ ...harvestView(), quality: dom.harvestQuality.value });
    });
    dom.harvestLayoutToggle.addEventListener("click", () => {
      const view = harvestView();
      applyHarvestView({ ...view, masonry: !view.masonry });
    });
    dom.harvestFitToggle.addEventListener("click", () => {
      const view = harvestView();
      applyHarvestView({ ...view, contain: !view.contain });
    });
    applyHarvestView(harvestView());
    dom.harvestToggleAll.addEventListener("click", () => {
      const all = state.harvestCandidates;
      const shouldSelect = state.harvestSelected.size < all.length;
      state.harvestSelected = shouldSelect ? new Set(all.map((entry) => entry.id)) : new Set();
      paintHarvestSelection();
    });
    dom.harvestDownloadButton.addEventListener("click", startHarvestDownload);
    dom.harvestCancelButton.addEventListener("click", () => {
      if (state.harvestQueue) state.harvestQueue.cancel();
    });
    dom.harvestRetryButton.addEventListener("click", async () => {
      if (!state.harvestQueue) return;
      const count = state.harvestQueue.retryFailed();
      if (!count) return;
      dom.queueFilter.value = "all";
      setHarvestStatus(`正在重试 ${count} 条…`);
      const queue = state.harvestQueue;
      const result = await queue.start();
      if (queue !== state.harvestQueue || result.active) return;
      setHarvestStatus(result.counts.failed
        ? `重试结束：仍有 ${result.counts.failed} 条失败。`
        : result.counts.canceled ? "已取消剩余重试任务。" : "重试完成，全部成功。", result.counts.failed > 0);
    });
    dom.harvestClearButton.addEventListener("click", () => {
      if (state.harvestQueue) state.harvestQueue.clearFinished();
    });
    window.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === "k") {
        event.preventDefault();
        setView("library");
        dom.searchInput.focus();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === "s" && !dom.drawerLayer.hidden) {
        event.preventDefault();
        saveProfile();
      }
      if (event.key === "Escape" && !dom.folderPickerLayer.hidden) {
        event.preventDefault();
        closeFolderPicker();
        return;
      }
      if (event.key === "Escape" && !dom.drawerLayer.hidden) {
        event.preventDefault();
        closeDrawer();
      }
    });
    // 抽屉是长表单，遮罩只负责阻挡背景交互；关闭统一走右上角与 Escape，
    // 防止用户在拖动滚动条、选择图片或移动鼠标时误触丢失上下文。
    window.addEventListener("beforeunload", (event) => {
      if (!state.dirty) return;
      event.preventDefault();
      event.returnValue = "";
    });
    applyLibraryView(libraryViewPrefs());
  }

  async function start() {
    bindDom();
    bindEvents();
    await applyTheme();
    await loadContext();
    try {
      const pinned = await eagle.window.isAlwaysOnTop();
      dom.pinButton.setAttribute("aria-pressed", String(Boolean(pinned)));
    } catch (_) {
      // Older Eagle builds can still use the rest of the plugin.
    }
  }

  eagle.onPluginCreate(start);
  eagle.onPluginShow(loadContext);
  eagle.onLibraryChanged(loadContext);
  eagle.onThemeChanged(applyTheme);
  if (typeof eagle.onPluginBeforeExit === "function") {
    eagle.onPluginBeforeExit(() => window.clearTimeout(state.backgroundTimer));
  }
})();
