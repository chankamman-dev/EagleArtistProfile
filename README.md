<div align="center">
  <img src="design/motuan-01/icon.png" width="108" alt="墨团与作品夹">
  <h1>画师 Library</h1>
  <p>从一张收藏找到画师，从画师找到下一张作品。</p>
  <p>
    <a href="https://github.com/chankamman-dev/EagleArtistProfile/releases/download/v0.11.0/EagleArtistProfile-0.11.0.zip"><img alt="下载 v0.11.0 ZIP" src="https://img.shields.io/badge/下载插件-v0.11.0-FF95B2?style=for-the-badge&labelColor=292934"></a>
    <img alt="Eagle 4" src="https://img.shields.io/badge/Eagle-4-9CCBFF?style=for-the-badge&labelColor=292934">
  </p>
  <p><a href="#install">安装与升级</a>　·　<a href="#guide">使用指南</a>　·　<a href="CHANGELOG.md">更新日志</a>　·　<a href="https://github.com/chankamman-dev/EagleArtistProfile/issues">反馈问题</a></p>
</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dark.png">
  <img alt="画师库：按画师浏览代表作、来源和未读数量" src="docs/screenshots/light.png" width="100%">
</picture>

画师 Library 是一款 **Eagle 4 桌面插件**。给已有的画师文件夹建档，把不同平台的名字和主页放在一起。选中一张图片时，也可以在 Eagle 右侧查看所属画师。

<a id="install"></a>
## 安装与升级

1. [下载 EagleArtistProfile-0.11.0.zip](https://github.com/chankamman-dev/EagleArtistProfile/releases/download/v0.11.0/EagleArtistProfile-0.11.0.zip)，解压到一个独立、方便长期保留的文件夹。请勿选用 GitHub 自动打包的 **Source code**。
2. 在 Eagle 的 **插件 → 开发者选项** 中导入本地插件，选择解压后包含 `manifest.json` 的目录。
3. 打开 **画师 Library → 选择文件夹**，先用一个文件夹试建档。若想保留原文件夹注释，保存前关闭「同步摘要到 Eagle 文件夹注释」。

升级前建议备份资源库中的 `.eagle-artist-library`，保留旧版插件副本，再更新已加载目录里的插件文件并重新加载。安装包是解压使用的 ZIP，不是双击安装文件。

<a id="guide"></a>
## 从收藏到新作

| 想做什么 | 从哪里开始 |
| --- | --- |
| 把不同账号放在同一份档案里 | 在画师卡片点 **设置**，补充别名和主页。缺头像时可预览公开头像或图库代表作。 |
| 整理已有图库 | 打开 **待处理 → 档案建议 → 智能补全**。核对匹配依据后再关联文件夹，不移动原作品。 |
| 只看最近收录 | 确认绑定 Danbooru 后，首次检查建立基线。后续收录按画师分组，手动决定是否入库。 |
| 主动采集 | 在 **作品采集** 输入标签，选目标文件夹。点图看大图，勾选后下载；失败项可在队列中重试。 |

| 待处理 · 按画师展开 | 作品采集 · 多选入库 |
| :---: | :---: |
| [![按画师查看新收录](docs/screenshots/inbox.png)](docs/screenshots/inbox.png) | [![浏览采集候选](docs/screenshots/collect.png)](docs/screenshots/collect.png) |

<sub>以上截图使用模拟档案和本地生成的示例图，不是实际图库。界面随 Eagle 切换深浅主题。</sub>

## 数据与联网

- 档案优先保存在当前资源库的 `.eagle-artist-library/library.json`，本机存储作为回退。头像在本地裁切压缩。
- 打开缺头像的档案或绑定账号时，插件会尝试读取支持的公开主页和头像图片。批量补全默认仅查本地；联网获取头像需另行勾选。
- 采集和更新检查会访问 Danbooru。**新收录不等于新发布**，检查更新不会自动下载。X 和微博的登录态动态追踪暂不支持。

<details>
<summary><strong>更多功能与使用细节</strong></summary>

### 画师卡片

- 点击卡片主体会直接打开对应的 Eagle 文件夹；Eagle 4.0 build18+ 会自动将主窗口带到最前。
- 卡片上的「设置」用于打开档案抽屉，不再重复显示文件夹名称。
- 卡片上半是一扇作品窗，只放作品本身；名字、作品数与来源在下方，文字不压图。
- 作品窗可使用当前 Eagle 选中素材、本地图片或文件夹自动代表图。
- 作品默认铺满作品窗，也可切换为完整显示或自由构图；支持缩放与拖动定位。
- 点击预览卡片中的头像即可修改头像，不再显示重复的独立头像编辑区。
- 画师库支持自动卡片宽度或固定 3–7 列；来源过多时折叠为 `···`，卡片保持等高。
- 0.9.0 起不再提供卡片渐变与图片透明度（它们只为文字压图服务）；已保存的主题数据仍留在资源库中。

### 平台身份

- X / Twitter 主页作为独立平台身份保存，为后续 EagleDrop 联动保留稳定结构。
- Danbooru 可以搜索画师条目、查看候选别名并由用户确认绑定。
- Danbooru 身份会保存 Artist ID、规范画师标签、来源网址、检查时间和作品游标。
- Pixiv、微博、个人主页等仍可作为客观主页链接保存。

### 待处理：新收录与档案建议

- “待处理”统一承载两类不同性质的事项：外部来源的新收录，以及本地图库的档案建议。
- 绑定后可手动检查最近 24 条 Danbooru 新收录。
- 新收录会进入独立收件箱，不会自动导入 Eagle。
- 收件箱支持按创作者分组或全部平铺，显示偏好只保存在本机。
- 可以逐条确认保存到对应创作者的 Eagle 文件夹；保存前会按 Danbooru post id 判重。
- 收件箱区分 Danbooru 条目页和原始来源链接。
- 支持单条标记已读、标记未读和全部标为已读。
- 网络限流、临时服务器错误和连接重置会进行有限退避重试。
- “档案建议”支持检查当前筛选或全部创作者；搜索/筛选变化会清空上一轮结果。
- 档案抽屉内的“创作者检查”只检查当前创作者，同时读取其 Danbooru 来源与最多 120 张关联素材。
- 建议可以逐条确认或忽略；忽略会持久化，不会在下次检查中反复出现。

### 后台更新提醒

- 可在设置中启用后台检查，并选择 6 小时、12 小时、24 小时、3 天或 7 天的检查间隔。
- 启用后只在 Eagle 正在运行时工作；插件窗口关闭后，服务仍会按计划检查已确认绑定的 Danbooru 来源。
- 一轮检查按档案串行执行并保留有限间隔，单个来源失败不会中断整批。
- 新线索仍然只进入“待处理”的“新收录”区；整批完成后最多发送一条汇总提醒，不会自动下载作品。
- 最近执行时间、下次执行时间和整批结果保存在当前资源库，不另建“任务”或“订阅”实体。

### 档案检查与补全

- “待处理 → 档案建议”会扫描每份档案已关联的 Eagle 文件夹说明与最多 120 张现有素材。
- 能从文件夹说明中提取客观主页链接，并从 Grabber 命名格式中统计稳定出现的画师标签。
- 可给出“添加主页”“添加别名”“验证 Danbooru 候选”和“使用现有代表图作头像”等建议。
- 扫描结果即时生成，不另存为实体；每条建议都要由用户点击确认后才写入。
- 不做画风、质量、用途或建模价值判断，也不会把推测直接覆盖到已确认档案。

### Eagle Inspector

- 图片右侧 Inspector 沿父子文件夹关系查找所属画师。
- 显示头像、名称、别名、平台入口、文件数量和待查看更新数。
- 保持紧凑，仅作为上下文速览，不复制完整 Library 编辑能力。

</details>

## 本地开发

使用 Node.js，在仓库根目录运行：

```sh
npm run check
npm test
node dev-server.js
```

打开 [本地预览](http://127.0.0.1:8137/dev.html?demo=1)。开发页以模拟 Eagle API 演示头像、搜索与入库，其他外部功能仍可能联网。浏览器预览不代替 Eagle 宿主测试。

<p align="center"><img src="design/motuan-01/mascot.png" width="82" alt="墨团抱着收藏的画"></p>
