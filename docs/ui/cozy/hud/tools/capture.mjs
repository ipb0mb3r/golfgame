// Capture script for the HUD mock-up (ui-designer, dev/design only): node docs/ui/cozy/hud/tools/capture.mjs
// Loads each hole in headless Chromium, freezes a frame, saves it with and without the HUD, and the HUD values to shots/data.js.
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const ROOT = '/home/user/golfgame', OUT = ROOT + '/docs/ui/cozy/hud/shots';
mkdirSync(OUT, { recursive: true });
const require = createRequire(ROOT + '/package.json');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const JOBS = [['mdw-01', '', 'meadow'], ['mdw-05', '', 'water'], ['alp-01', '', 'snow'], ['mtn-07', '', 'mountain'], ['mdw-01', '&biome=island-day', 'island']];
const SIZES = [['p', 390, 844, ['aim', 'meter', 'flight', 'putt']], ['l', 844, 390, ['meter', 'putt']]];
const HIDE = '#info,#side,#bottom,#msg,#aimLabel,#pauseBtn,#tuned,#biomeBadge{visibility:hidden!important}';
const data = {};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [hole, extra, tag] of JOBS) for (const [o, w, h, states] of SIZES) {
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
    const key = `${tag}-${o}-${state}`;
    await page.screenshot({ path: `${OUT}/${key}-before.jpg`, type: 'jpeg', quality: 72 });
    const d = await page.evaluate(() => {
      const $ = id => document.getElementById(id), vis = el => el && !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
      const bar = $('meterBar').getBoundingClientRect();
      const pct = el => { const r = el.getBoundingClientRect(); return { l: +(100 * (r.left - bar.left) / bar.width).toFixed(2), w: +(100 * r.width / bar.width).toFixed(2), on: vis(el) && r.width > 0 }; };
      const rect = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
      const mm = $('minimap');
      return {
        title: $('holeTitle').textContent, info: [...$('info').querySelectorAll('div:not(.title)')].map(d => d.innerHTML).filter(Boolean),
        infoHTML: $('info').innerHTML,
        wind: $('windTxt').textContent, windRot: $('windArrow').style.transform,
        mm: mm.toDataURL('image/png'), mmRect: rect(mm), sideRect: rect($('side')), infoRect: rect($('info')),
        club: $('clubName').textContent, clubDist: $('clubDist').textContent, hint: $('hint').textContent, hintWarn: $('hint').classList.contains('warn'),
        putt: $('meterWrap').classList.contains('putt'), nopower: $('meterBar').classList.contains('nopower'),
        fill: pct($('meterFill')), sweet: pct($('sweet')), cap: pct($('capShade')), pin: pct($('pinTick')), pinFlip: $('pinTick').classList.contains('flip'),
        power: pct($('powerMark')), marker: pct($('marker')), sections: [...$('sections').children].map(c => pct(c).l),
        aimLabel: vis($('aimLabel')) ? { t: $('aimLabel').textContent, cls: $('aimLabel').className, ...rect($('aimLabel')) } : null,
        msg: $('msg').classList.contains('show') ? $('msg').innerHTML : '',
        view: vis($('viewBtn')) ? { t: $('viewBtn').textContent, on: $('viewBtn').classList.contains('on') } : null,
        slope: vis($('slopeBtn')) ? { t: $('slopeBtn').textContent, on: $('slopeBtn').classList.contains('on') } : null,
        impact: vis($('impactBox')), skip: vis($('skipBtn')), bottomRect: rect($('bottom')), meterRect: rect($('meterWrap')),
        biome: $('biomeBadge').hidden ? '' : $('biomeBadge').textContent,
      };
    });
    await page.addStyleTag({ content: HIDE }).then(h => h.evaluate(n => n.id = 'hidehud'));
    await page.waitForTimeout(60);
    await page.screenshot({ path: `${OUT}/${key}-clean.jpg`, type: 'jpeg', quality: 72 });
    await page.evaluate(() => document.getElementById('hidehud').remove());
    data[key] = d; await thaw(); console.log(key, d.msg || '', d.hint);
  };
  try {
    await page.goto(`http://golf.test/index.html?hole=${hole}&seed=7&sound=0${extra}`);
    await page.waitForFunction(() => window.__golf?.state === 'intro', null, { timeout: 120000 });
    await page.evaluate(() => document.getElementById('startBtn').click());
    await page.waitForFunction(() => { const g = window.__golf; if (g.state === 'flyover') g.skip(); return g.state === 'aim'; }, null, { timeout: 120000 });
    await frames(20);
    if (states.includes('aim')) await grab('aim');
    await page.evaluate(() => window.__golf.swing()); await page.waitForTimeout(700);
    await grab('meter');
    if (states.includes('flight')) {
      await page.evaluate(() => window.__golf.swing()); await page.waitForTimeout(250);
      await page.evaluate(() => window.__golf.swing()); await page.waitForTimeout(150);
      await page.waitForFunction(() => window.__golf.canSkip, null, { timeout: 30000 }).catch(() => {});
      await page.evaluate(() => window.__golf.skip());
      await page.waitForFunction(() => window.__golf.state === 'aim', null, { timeout: 60000 });
      await page.evaluate(() => window.__golf.testHit(0.99, 0)); await page.waitForTimeout(520);
      await grab('flight');
    } else {
      await page.evaluate(() => window.__golf.swing()); await page.waitForTimeout(250);
      await page.evaluate(() => window.__golf.swing());
    }
    await page.waitForFunction(() => { const g = window.__golf; if (g.canSkip) g.skip(); return g.state === 'aim' || g.state === 'holed'; }, null, { timeout: 60000 });
    await page.evaluate(() => { const g = window.__golf; const H = g.HOLE; g.place(H.x + 3, H.z + 3); });
    await frames(10);
    await page.evaluate(() => { const g = window.__golf; const s = g.slopeGrid(); if (!s?.shown && document.getElementById('slopeBtn').getAttribute('aria-pressed') !== 'true') g.slopesTap(); });
    await frames(15);
    await grab('putt');
  } catch (e) { console.log(tag, o, 'FAIL', e.message.split('\n')[0]); }
  await page.close();
}
await browser.close();
writeFileSync(`${OUT}/data.js`, 'window.HUD_SHOTS = ' + JSON.stringify(data) + ';\n');
