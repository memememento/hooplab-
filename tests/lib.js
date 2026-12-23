/* Shared helpers for the browser tests: a tiny static server for the built site + a PASS/FAIL counter. */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ics': 'text/calendar', '.svg': 'image/svg+xml' };
function serve() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${s.address().port}/`, close: () => new Promise(d => s.close(d)) }));
  });
}
let pass = 0, fail = 0;
function ok(cond, name, extra = '') { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } }
function near(a, b, tol, name) { ok(Math.abs(a - b) <= tol, name, `got ${a}, wanted ${b} ± ${tol}`); }
function done() { console.log(`\n${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0; }
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true };
/* the session-complete screen covers the app: wait for it, tap Done, wait until it is gone */
async function dismissCele(page) { await page.waitForSelector('#cele.on', { timeout: 5000 }); await page.click('#cele [data-act="celeClose"]'); await page.waitForFunction(() => !document.querySelector('#cele')); }
module.exports = { ROOT, serve, ok, near, done, PHONE, dismissCele };
