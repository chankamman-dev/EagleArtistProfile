// 开发预览服务器。
//
// 这个插件只能跑在 Eagle 里，而 Eagle 之外没有 window.eagle，
// 界面根本起不来 —— 交互自查只能靠用户真机截图，反馈循环太长。
// 这里起一个纯静态服务，并在 /dev.html 动态生成一份「注入了假 eagle 的 index.html」：
// 不复制 HTML（复制必然漂移），而是读取 index.html 后在 plugin.js 之前
// 插入 js/dev-eagle.js。
//
// 用法：node dev-server.js  →  http://localhost:8137/dev.html
// 追加 ?reset=1 可重置种子数据。
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = 8137;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};

function devHtml() {
  const raw = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const marker = '<script src="js/plugin.js"></script>';
  if (!raw.includes(marker)) {
    throw new Error("index.html 里找不到 plugin.js 的 <script> 标签，注入点丢了");
  }
  return raw.replace(marker, '<script src="js/dev-eagle.js"></script>\n  ' + marker);
}

// 假作品图走真实 HTTP 路由，而不是 data URI ——
// core.normalizeUrl 只接受 http(s)，data URI 会被判为无效地址，
// 收件箱因此全是「无预览」，而这套界面的主角恰恰是作品图本身。
// 走 HTTP 还能顺带真实测到加载、显影、error 自愈这条链路。
function artSvg(seed, dark) {
  let hash = 0;
  for (const ch of String(seed)) hash = (hash * 31 + ch.codePointAt(0)) % 360;
  const l1 = dark ? 16 : 60;
  const l2 = dark ? 8 : 36;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="540">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`
    + `<stop offset="0" stop-color="hsl(${hash},58%,${l1}%)"/>`
    + `<stop offset="1" stop-color="hsl(${(hash + 70) % 360},52%,${l2}%)"/></linearGradient></defs>`
    + `<rect width="720" height="540" fill="url(#g)"/>`
    + `<circle cx="500" cy="200" r="150" fill="hsl(${(hash + 150) % 360},66%,${dark ? 26 : 76}%)" opacity=".5"/>`
    + `<circle cx="230" cy="400" r="90" fill="hsl(${(hash + 250) % 360},60%,${dark ? 30 : 82}%)" opacity=".4"/>`
    + `<text x="28" y="504" font-size="30" fill="rgba(255,255,255,.42)" font-family="sans-serif">${seed}</text>`
    + `</svg>`;
}

http.createServer((request, response) => {
  try {
    const url = new URL(request.url, `http://localhost:${PORT}`);
    if (url.pathname.startsWith("/art/")) {
      const seed = decodeURIComponent(url.pathname.slice(5).replace(/\.svg$/, ""));
      response.writeHead(200, { "Content-Type": MIME[".svg"] });
      response.end(artSvg(seed, url.searchParams.get("dark") === "1"));
      return;
    }
    if (url.pathname === "/" || url.pathname === "/dev.html") {
      response.writeHead(200, { "Content-Type": MIME[".html"] });
      response.end(devHtml());
      return;
    }
    const file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404);
      response.end("not found");
      return;
    }
    response.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    response.end(fs.readFileSync(file));
  } catch (error) {
    response.writeHead(500);
    response.end(String(error && error.message));
  }
}).listen(PORT, () => {
  console.log(`artist-library dev server: http://localhost:${PORT}/dev.html`);
});
