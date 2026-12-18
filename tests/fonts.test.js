// CZ1 (UI spec docs/ui/cozy/SPEC.md §2): the self-hosted fonts. First load stays light: every face swaps
// (the game never waits for a font), only the two the main menu needs are preloaded, nothing comes from a font service.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const credits = readFileSync(new URL('assets/CREDITS.md', root), 'utf8');
const FONTS = ['fredoka-latin-500-normal', 'fredoka-latin-600-normal', 'nunito-latin-400-normal', 'nunito-latin-600-normal', 'nunito-latin-800-normal'];

test('CZ1: the 5 font files and their OFL licences are in assets/fonts/ and credited', () => {
  let total = 0;
  for (const f of FONTS) {
    const url = new URL(`assets/fonts/${f}.woff2`, root);
    assert.ok(existsSync(url), f);
    assert.equal(readFileSync(url).subarray(0, 4).toString('latin1'), 'wOF2', `${f} is a WOFF2 file`);
    total += statSync(url).size;
    assert.match(credits, new RegExp(`${f}\\.woff2`), `${f} in assets/CREDITS.md`);
  }
  assert.ok(total < 100 * 1024, `the fonts stay small (${total} bytes)`);
  for (const l of ['LICENSE-fredoka.txt', 'LICENSE-nunito.txt']) {
    assert.match(readFileSync(new URL(`assets/fonts/${l}`, root), 'utf8'), /SIL Open Font License, Version 1\.1/, l);
  }
});

test('CZ1: every @font-face swaps and points at a file that exists; the font stacks fall back to system fonts', () => {
  const faces = html.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(faces.length, FONTS.length);
  for (const f of faces) {
    assert.match(f, /font-display:\s*swap/, f);
    const src = f.match(/url\(([^)]+)\)/)[1];
    assert.ok(src.startsWith('assets/fonts/') && existsSync(new URL(src, root)), src);
  }
  assert.match(html, /--font-head:\s*"Fredoka", "Nunito", system-ui, sans-serif;/);
  assert.match(html, /--font-body:\s*"Nunito", system-ui, sans-serif;/);
});

test('CZ1: only two fonts are preloaded (the main menu\'s), as woff2 with crossorigin, after the module preloads; no font service', () => {
  const pre = html.match(/<link rel="preload"[^>]*>/g) ?? [];
  assert.deepEqual(pre.map(l => l.match(/href="([^"]+)"/)[1]), ['assets/fonts/fredoka-latin-600-normal.woff2', 'assets/fonts/nunito-latin-600-normal.woff2']);
  for (const l of pre) assert.match(l, /as="font" type="font\/woff2" crossorigin/);
  assert.ok(html.indexOf('<!-- modulepreload:end -->') < html.indexOf('<link rel="preload"'), 'the game modules are asked for first');
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|use\.typekit|fontsource/i);
});
