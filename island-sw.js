// 只在玩家主动下载时注册。城市的二进制资源由游戏自己从 xm-online-1 读取。
const root = new URL(self.registration.scope);
const shelf = 'xm-shelf:' + root.pathname;
const marker = new URL('island-installed',root).href;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function saved(path) {
  const current = await caches.match(marker,{cacheName:shelf});
  if (!current) return;
  const key = await current.text();
  if (!key.startsWith(shelf + ':')) return;
  return caches.match(new URL(path || 'index.html',root).href,{cacheName:key,ignoreVary:true});
}

async function serve(req, url, path) {
  const page = !path || path.endsWith('.html');
  const pinned = url.searchParams.get('offline') === '1' || url.searchParams.get('app') === '1';
  const copy = await saved(path).catch(()=>null);
  if (!copy) return fetch(req);
  if (!page || pinned || !self.navigator.onLine) return copy;
  // 普通网址优先检查线上新版本。信号弱或断网时仍可打开已下载的版本。
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), 4500);
  try {
    const live = await fetch(req,{signal:controller.signal});
    return live.ok ? live : copy;
  } catch { return copy; }
  finally { clearTimeout(timer); }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('Range') || req.headers.has('X-XM-Download')) return;
  const url = new URL(req.url);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const path = url.pathname.slice(root.pathname.length);
  if (!['','index.html','game.html','offline.html','island.webmanifest','icon.webp','cover.jpg'].includes(path) &&
      !/^(assets|v2)\/.+\.(png|jpg|webp)$/.test(path) && !/^assets\/media\/field\/\w+\.ogg$/.test(path)) return;
  event.respondWith(serve(req,url,path));
});
