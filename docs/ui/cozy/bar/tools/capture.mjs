// Capture script for the power bar / impact ball mock-up (ui-designer, design only): node docs/ui/cozy/bar/tools/capture.mjs
// Loads holes in headless Chromium, freezes a frame, saves it with the real HUD and with only the meter + impact ball hidden,
// and writes the meter / ball values and positions to shots/data.js.
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../../..'), OUT = join(ROOT, 'docs/ui/cozy/bar/shots');
mkdirSync(OUT, { recursive: true });
const require = createRequire(join(ROOT, 'package.json'));
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const JOBS = [['mdw-01', 'meadow'], ['alp-01', 'snow']];
const SIZES = [['s', 320, 568], ['l', 844, 390]];
const HUDS = ['paper', 'glass'];
const HIDE = '#meterWrap,#impactBox{visibility:hidden!important}';
const data = {};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [hole, tag] of JOBS) for (const [o, w, h] of SIZES) for (const hud of HUDS) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.host !== 'golf.test') return route.abort();
    const file = join(ROOT, decodeURIComponent(url.pathname));
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] || 'application/octet-stream' });
  });
  page.on('pageerror', e => console.log(tag, 'ERR', e.message));
  const frames = n => page.evaluate(k => new Promise(res => { const f = () => (--k <= 0 ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const freeze = () => page.evaluate(() => { window.__q = []; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = cb => { window.__q.push(cb); return 0; }; });
  const thaw = () => page.evaluate(() => { window.requestAnimationFrame = window.__raf; const q = window.__q; window.__q = []; q.forEach(cb => requestAnimationFrame(cb)); });
  const grab = async state => {
    await freeze(); await page.waitForTimeout(120);
    const key = `${tag}-${o}-${hud}-${state}`;
    await page.screenshot({ path: `${OUT}/${key}-before.jpg`, type: 'jpeg', quality: 74 });
    data[key] = await page.evaluate(() => {
      const $ = id => document.getElementById(id), vis = el => el && !el.hidden && getComputedStyle(el).display !== 'none';
      const bar = $('meterBar').getBoundingClientRect();
      const pct = el => { const r = el.getBoundingClientRect(); return { l: +(100 * (r.left - bar.left) / bar.width).toFixed(2), w: +(100 * r.width / bar.width).toFixed(2), on: vis(el) && r.width > 0 }; };
      const rect = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
      const ib = $('impactBall'), dot = $('impactDot');
      return {
        putt: $('meterWrap').classList.contains('putt'), meterRect: rect($('meterWrap')),
        fill: pct($('meterFill')), sweet: pct($('sweet')), cap: pct($('capShade')), pin: pct($('pinTick')), pinFlip: $('pinTick').classList.contains('flip'),
        power: pct($('powerMark')), marker: pct($('marker')), sections: [...$('sections').children].map(c => pct(c).l),
        impact: vis($('impactBox')) ? { ...rect(ib), dx: parseFloat(dot.style.left) || 50, dy: parseFloat(dot.style.top) || 50, cap: $('impactCap').textContent } : null,
      };
    });
    await page.addStyleTag({ content: HIDE }).then(h => h.evaluate(n => n.id = 'hidebar'));
    await page.waitForTimeout(60);
    await page.screenshot({ path: `${OUT}/${key}-clean.jpg`, type: 'jpeg', quality: 74 });
    await page.evaluate(() => document.getElementById('hidebar').remove());
    await thaw(); console.log(key);
  };
  try {
    await page.goto(`http://golf.test/index.html?hole=${hole}&seed=7&sound=0&hud=${hud}`);
    await page.waitForFunction(() => window.__golf?.state === 'intro', null, { timeout: 120000 });
    await page.evaluate(() => document.getElementById('startBtn').click());
    await page.waitForFunction(() => { const g = window.__golf; if (g.state === 'flyover') g.skip(); return g.state === 'aim'; }, null, { timeout: 120000 });
    await frames(20);
    await page.evaluate(() => window.__golf.setImpact({ x: 0.35, y: -0.3 })).catch(() => {});
    await frames(5);
    await grab('aim');
    await page.evaluate(() => window.__golf.swing()); await page.waitForTimeout(650);
    await grab('meter');
    await page.evaluate(() => window.__golf.swing());
    // the marker comes back: freeze it just right of the accuracy window
    await page.waitForFunction(() => { const m = parseFloat(document.getElementById('marker').style.left); return m < 26; }, null, { timeout: 10000, polling: 'raf' }).catch(() => {});
    await grab('back');
    await page.evaluate(() => window.__golf.swing());
    await page.waitForFunction(() => { const g = window.__golf; if (g.canSkip) g.skip(); return g.state === 'aim' || g.state === 'holed'; }, null, { timeout: 60000 });
    await page.evaluate(() => { const g = window.__golf; const H = g.HOLE; g.place(H.x + 3, H.z + 3); });
    await frames(10); await page.evaluate(() => window.__golf.swing()); await page.waitForTimeout(500);
    await grab('putt');
  } catch (e) { console.log(tag, o, hud, 'FAIL', e.message.split('\n')[0]); }
  await page.close();
}
await browser.close();
writeFileSync(`${OUT}/data.js`, 'window.BAR_SHOTS = ' + JSON.stringify(data) + ';\n');
