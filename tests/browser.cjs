const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

function playwright() {
  if (process.env.PLAYWRIGHT_MODULE) return require(process.env.PLAYWRIGHT_MODULE);
  try { return require('playwright'); } catch {}
  const cache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  for (const entry of fs.readdirSync(cache)) {
    const candidate = path.join(cache, entry, 'node_modules', 'playwright');
    if (fs.existsSync(path.join(candidate, 'package.json'))) return require(candidate);
  }
  throw new Error('Install playwright or set PLAYWRIGHT_MODULE.');
}

async function start(root = path.resolve(__dirname, '..'), options = {}) {
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    if (pathname === '/favicon.ico') { response.writeHead(204).end(); return; }
    fs.readFile(file, (error, data) => {
      response.writeHead(error ? 404 : 200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      response.end(error ? 'Not found' : data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await playwright().chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  const errors = [], failedRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { page, context, browser, url, errors, failedRequests, close: async () => { await browser.close(); await new Promise(resolve => server.close(resolve)); } };
}

async function scroll(page, top) {
  await page.evaluate(top => {
    if (typeof lenis !== 'undefined' && lenis) {
      lenis.resize();
      lenis.scrollTo(top, { immediate: true });
    }
    else window.scrollTo(0, top);
  }, top);
  await page.waitForTimeout(100);
}

module.exports = { start, scroll };
