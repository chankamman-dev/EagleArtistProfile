**[下载画师 Library v0.11.0 · ZIP](https://github.com/chankamman-dev/EagleArtistProfile/releases/download/v0.11.0/EagleArtistProfile-0.11.0.zip)**　｜　[安装与升级](https://github.com/chankamman-dev/EagleArtistProfile#install)

这次更新让已有的画师文件夹更容易整理。打开一份缺头像的档案，或从「待处理 → 档案建议」开始扫描，先看候选和匹配依据，再决定写入哪些信息。

### 新功能

- **公开头像候选**：尝试从 X / Twitter、Pixiv、微博和 Bilibili 的公开主页获取头像。无法读取时尝试图库代表作。采用后进入草稿，保存才生效，不自动替换已有头像。
- **智能关联文件夹**：综合画师名、别名、账号、Danbooru 标签与社媒主页寻找唯一匹配。存在冲突时不推荐。附加关联可解除，不移动原图，也不更改主下载目录。
- **档案补全**：从已确认的 Danbooru 身份提取别名和主页建议，识别同一账号的 Twitter / X 链接。批量扫描默认仅检查本地，可选联网获取缺失头像；中途停止会保留已完成的结果。

### 安装与升级

下载下方 Assets 中的 **EagleArtistProfile-0.11.0.zip**，不要选 Source code。解压至独立目录，在 Eagle 4 的「插件 → 开发者选项」导入包含 `manifest.json` 的目录。已有用户请先备份资源库内的 `.eagle-artist-library`，再更新插件文件并重新加载。

### 验证与限制

153 项自动化测试通过，已在浏览器模拟环境验证头像保存、文件夹关联与解除、停止扫描。公开头像受站点登录和网络限制。尚未在真实 Eagle 资源库完成本版端到端验收，建议先用少量档案试用。

**SHA-256** · `EagleArtistProfile-0.11.0.zip`

```text
10fede2163b3c53ecdc72ee94449dd5fb6a2fbd3f53aa69072f894d124390dfd
```
