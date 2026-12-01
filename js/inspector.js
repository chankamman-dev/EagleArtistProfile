(function initArtistLibraryInspector() {
  "use strict";

  const core = window.ArtistProfileCore;
  const storeApi = window.ArtistProfileStore;
  const FOCUS_KEY = "eagle-artist-library-focus";
  const dom = {};
  let activeProfile = null;
  let activeFolder = null;
  let hintTimer = null;

  function bindDom() {
    for (const id of [
      "fileCount", "loadingState", "emptyState", "profileState", "avatar",
      "displayName", "aliases", "openFolderButton", "openLibraryButton",
      "links", "updatedAt", "unreadCount", "jumpHint"
    ]) dom[id] = document.getElementById(id);
  }

  async function applyTheme(theme) {
    document.body.dataset.theme = theme || await eagle.app.theme;
  }

  function showEmpty() {
    dom.loadingState.hidden = true;
    dom.emptyState.hidden = false;
    dom.profileState.hidden = true;
  }

  function renderAvatar(profile, fallback) {
    const source = profile.avatar && (profile.avatar.dataUrl || profile.avatar.url);
    dom.avatar.innerHTML = source
      ? `<img src="${core.escapeHtml(source)}" alt="">`
      : `<span>${core.escapeHtml((profile.displayName || fallback || "?").slice(0, 1).toUpperCase())}</span>`;
  }

  async function renderProfile(profile, folders) {
    activeProfile = core.createProfile(profile);
    activeFolder = folders.find((folder) => folder.id === activeProfile.primaryFolderId)
      || await eagle.folder.getById(activeProfile.primaryFolderId);
    if (!activeFolder) {
      showEmpty();
      return;
    }

    dom.loadingState.hidden = true;
    dom.emptyState.hidden = true;
    dom.profileState.hidden = false;
    dom.displayName.textContent = activeProfile.displayName || activeFolder.name;
    renderAvatar(activeProfile, activeFolder.name);
    dom.aliases.textContent = activeProfile.aliases.join(" · ");
    dom.aliases.hidden = activeProfile.aliases.length === 0;
    dom.updatedAt.textContent = core.formatDate(activeProfile.updatedAt);
    const unread = activeProfile.updates.filter((entry) => !entry.seen).length;
    dom.unreadCount.textContent = unread ? `${unread} 条待查看` : "无待查看更新";
    dom.unreadCount.classList.toggle("has-unread", unread > 0);
    dom.links.innerHTML = core.profileLinks(activeProfile).slice(0, 5).map((link, index) => `
      <button class="link-chip" type="button" data-link-index="${index}" title="${core.escapeHtml(link.url)}">
        ${core.escapeHtml(link.label)}
      </button>
    `).join("");

    try {
      const count = await eagle.item.count({ folders: activeProfile.folderIds });
      dom.fileCount.textContent = `${count} 个文件`;
      dom.fileCount.hidden = false;
    } catch (_) {
      dom.fileCount.hidden = true;
    }
  }

  async function load() {
    const selected = await eagle.item.getSelected();
    if (selected.length !== 1) {
      showEmpty();
      return;
    }
    const library = await eagle.library.info();
    const store = storeApi.load(eagle, window.localStorage, library);
    const profiles = storeApi.listProfiles(store, library.path);
    if (!profiles.length) {
      showEmpty();
      return;
    }
    // getAll() 返回树；摊平后父级回溯才能找到子文件夹里的图片所属画师。
    const folders = core.flattenFolders(await eagle.folder.getAll());
    const profile = core.profileForItem(selected[0], folders, profiles);
    if (!profile) {
      showEmpty();
      return;
    }
    await renderProfile(profile, folders);
  }

  // Eagle 的插件 API 没有"从 inspector 打开主窗口"的能力
  // （eagle.window.* 只作用于当前窗口，eagle.plugin.* 只有 manifest/path/operationMode）。
  // 所以这里只登记意图：主窗口下次打开时会自动定位到这位画师。
  function requestLibraryFocus() {
    if (!activeProfile) return;
    try {
      window.localStorage.setItem(FOCUS_KEY, JSON.stringify({
        artistId: activeProfile.id,
        at: Date.now()
      }));
      dom.jumpHint.textContent = "已定位：打开「画师 Library」即可直接看到这位画师。";
    } catch (_) {
      dom.jumpHint.textContent = "无法记录跳转目标，请在画师 Library 中手动搜索。";
    }
    dom.jumpHint.hidden = false;
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => { dom.jumpHint.hidden = true; }, 4000);
  }

  function bindEvents() {
    dom.openLibraryButton.addEventListener("click", requestLibraryFocus);
    dom.openFolderButton.addEventListener("click", () => {
      if (activeFolder) activeFolder.open();
    });
    dom.links.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-link-index]");
      if (!button || !activeProfile) return;
      const link = core.profileLinks(activeProfile)[Number(button.dataset.linkIndex)];
      if (link && link.url) await eagle.shell.openExternal(link.url);
    });
  }

  async function start() {
    bindDom();
    bindEvents();
    await applyTheme();
    await load();
  }

  eagle.onPluginCreate(start);
  eagle.onPluginShow(load);
  eagle.onThemeChanged(applyTheme);
  eagle.onLibraryChanged(load);
})();
