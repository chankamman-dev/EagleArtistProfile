const assert = require("assert");
const fs = require("fs");
const path = require("path");

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const plugin = fs.readFileSync(path.join(root, "js", "plugin.js"), "utf8");

test("档案建议属于待处理视图，不会泄漏到采集页之前", () => {
  const updatesStart = html.indexOf('<div id="updatesView"');
  const auditStart = html.indexOf('pending-section--audit');
  const harvestStart = html.indexOf('<div id="harvestView"');
  const prematureClose = html.indexOf("</div>\n\n          <section class=\"pending-section pending-section--audit\"", updatesStart);
  assert.ok(updatesStart >= 0 && auditStart > updatesStart && harvestStart > auditStart);
  assert.strictEqual(prematureClose, -1, "updatesView 不能在档案建议前关闭");
});

test("抽屉保存和后台检查共用运行态合并入口", () => {
  assert.match(plugin, /core\.mergeProfileRuntime\(draft, latest\)/);
  assert.match(plugin, /syncOpenDraftRuntime\(savedProfile\.id\)/);
  assert.match(plugin, /syncOpenDraftRuntime\(profileId\)/);
});

test("收件箱同时提供按组与全部保存的显式入口", () => {
  assert.match(html, /id="saveAllUpdatesButton"/);
  assert.match(plugin, /data-save-update-group=/);
  assert.match(plugin, /function saveAllUpdatesToEagle/);
});

test("卡片外观默认按需展开，不压过档案主体", () => {
  assert.match(html, /id="cardStyleEditorContent"[^>]*hidden/);
  assert.match(html, /id="cardStyleToggle"[^>]*aria-expanded="false"/);
  assert.match(plugin, /function setCardEditorOpen\(open\)/);
});

test("待处理的单图详情使用独立面板，不撑开素材网格", () => {
  assert.match(html, /id="updateDetailLayer"/);
  assert.match(plugin, /function openUpdateDetail\(profileId, updateId\)/);
  assert.match(plugin, /openUpdateDetail\(toggle\.dataset\.profileId, toggle\.dataset\.toggleUpdate\)/);
});

test("作品详情使用原图、完整分类标签与独立滚动侧栏", () => {
  const css = fs.readFileSync(path.join(root, "css", "styles.css"), "utf8");
  const detailRenderer = plugin.slice(
    plugin.indexOf("function renderUpdateDetail()"),
    plugin.indexOf("async function hydrateUpdateDetail")
  );
  assert.match(plugin, /const imageUrl = update\.imageUrl \|\| update\.largeImageUrl \|\| update\.previewUrl/);
  assert.match(plugin, /updateTagGroup\("内容标签", "general", update\.generalTags\)/);
  assert.match(plugin, /updateTagGroup\("元数据", "meta", update\.metaTags\)/);
  assert.match(plugin, /updateCommentaryMarkup\(update\.commentary\)/);
  assert.doesNotMatch(detailRenderer, /\.slice\(/);
  assert.match(css, /\.update-detail__sidebar \{[^}]*overflow-y: auto/);
  assert.match(css, /\.update-detail__media \{[^}]*grid-template-rows: minmax\(0, 1fr\) auto/);
  assert.match(css, /\.update-detail__image img \{[^}]*width: 100%;[^}]*height: 100%;[^}]*object-fit: contain/);
  assert.doesNotMatch(css, /\.update-detail__image \{[^}]*max-height: calc\(100vh/);
});

test("采集与待处理复用同一套详情面板和信息层级", () => {
  assert.match(html, /id="harvestLightbox" class="update-detail-layer harvest-detail-layer"/);
  assert.match(html, /id="harvestDetailSidebar"/);
  assert.match(plugin, /entry\.downloadUrl \|\| entry\.sampleUrl \|\| entry\.previewUrl/);
  assert.match(plugin, /updateTagGroup\("内容标签", "general", entry\.generalTags\)/);
  assert.match(plugin, /updateCommentaryMarkup\(entry\.commentary\)/);
  assert.doesNotMatch(html, /class="lightbox"/);
});

test("保存前必须补齐作者原文，采集与收件箱共用完整注释", () => {
  assert.match(plugin, /await connectors\.fetchArtistCommentary\(candidate\.id\)/);
  assert.match(plugin, /update = await loadCompleteUpdate\(update\)/);
  assert.match(plugin, /原始简介属于保存载荷的一部分/);
});

test("待处理缩略图完整显示，按创作者布局占满内容列", () => {
  const css = fs.readFileSync(path.join(root, "css", "styles.css"), "utf8");
  assert.match(css, /\.update-card__image img \{ display: block; width: 100%; height: auto; max-height: none; object-fit: contain; \}/);
  assert.match(css, /\.update-grid\.is-grouped \{ display: grid; grid-template-columns: minmax\(0, 1fr\)(?: !important)?;/);
});

test("plugin window can maximize without a low-resolution cap", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.strictEqual(manifest.main.maximizable, true);
  assert.strictEqual(manifest.main.fullscreenable, true);
  assert.strictEqual(manifest.main.resizable, true);
  assert.strictEqual(Object.hasOwn(manifest.main, "maxWidth"), false);
  assert.strictEqual(Object.hasOwn(manifest.main, "maxHeight"), false);
});

test("collapsed update groups keep a visual preview and expanded groups use masonry", () => {
  const css = fs.readFileSync(path.join(root, "css", "styles.css"), "utf8");
  assert.match(plugin, /function updateMarqueeMarkup\(profile, updates\)/);
  assert.match(css, /\.update-group__marquee-track .*animation: update-marquee/);
  assert.match(css, /\.update-group__grid \{ display: block; column-width: 180px;/);
});

test("全局偏好集中到独立设置页，业务页面不再保留重复入口", () => {
  const settingsStart = html.indexOf('id="settingsView"');
  assert.ok(settingsStart > 0);
  for (const id of [
    "libraryColumnCount", "libraryCardWidth", "backgroundUpdateEnabled",
    "backgroundUpdateInterval", "harvestConcurrency", "harvestDelay", "settingsSoundEnabled"
  ]) {
    assert.ok(html.indexOf(`id="${id}"`, settingsStart) > settingsStart, `${id} 应位于设置页`);
  }
  assert.match(html, /data-view="settings"/);
  assert.doesNotMatch(html, /id="displaySettingsButton"/);
  assert.doesNotMatch(html, /id="harvestSettingsToggle"/);
  assert.match(plugin, /\["library", "updates", "harvest", "settings"\]\.includes\(nextView\)/);
  assert.match(plugin, /function renderSettings\(\)/);
  assert.match(plugin, /querySelectorAll\("\.primary-nav, \.secondary-nav"\)/);
  assert.match(plugin, /settingsSoundEnabled\.addEventListener\("change"/);
});

test("档案跳转与折叠控件都指向存在的节点", () => {
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
  assert.strictEqual(ids.length, new Set(ids).size);
  for (const [, id] of html.matchAll(/(?:data-jump|aria-controls)="([^"]+)"/g)) assert.ok(ids.includes(id), id);
});

test("收件箱展开不重建整页，队列在无限滚动区前且增量更新", () => {
  const toggle = plugin.slice(plugin.indexOf("function toggleUpdateGroup"), plugin.indexOf("function updateAspectRatio"));
  assert.match(toggle, /setFold/);
  assert.doesNotMatch(toggle, /renderUpdates\(/);
  assert.ok(html.indexOf('id="harvestQueueSection"') < html.indexOf('id="harvestGrid"'));
  assert.doesNotMatch(plugin, /harvestQueueList\.innerHTML/);
});

console.log("ui contract tests passed");
