const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const sharedCss = fs.readFileSync('styles.css', 'utf8');
const desktopCss = fs.existsSync('styles-desktop.css')
  ? fs.readFileSync('styles-desktop.css', 'utf8')
  : '';

assert.match(html, /href="styles-desktop\.css"/, 'desktop stylesheet is not loaded');
assert.match(html, /href="styles-mobile\.css"/, 'mobile stylesheet must remain loaded');
assert.doesNotMatch(html, /href="animated-arrow\.css"/, 'unused animated-arrow stylesheet is still loaded');
assert.doesNotMatch(html, /src="plasma-dots\.js"/, 'hidden plasma runtime is still loaded');
assert.doesNotMatch(html, /class="site-plasma-band"/, 'hidden plasma host remains in the page');

for (const id of ['expertise', 'projects', 'approach', 'innovation', 'about']) {
  const sectionMatch = html.match(new RegExp(`<section[^>]+id="${id}"[\\s\\S]*?<\\/section>`));
  assert.ok(sectionMatch, `missing #${id} section`);
  assert.match(sectionMatch[0], /section-intro/, `#${id} has no canonical section intro`);
  assert.match(sectionMatch[0], /section-heading/, `#${id} has no canonical section heading`);
}

for (const id of ['expertise', 'approach', 'innovation', 'about']) {
  const sectionMatch = html.match(new RegExp(`<section[^>]+id="${id}"[\\s\\S]*?<\\/section>`));
  assert.match(sectionMatch[0], /section-lede/, `#${id} has no canonical section lede`);
}

assert.match(
  desktopCss,
  /@media\s*\(min-width:\s*981px\)/,
  'desktop stylesheet must be scoped to min-width: 981px'
);
assert.match(desktopCss, /\.section-heading\s*\{/, 'desktop section heading primitive is missing');
assert.match(desktopCss, /\.section-lede\s*\{/, 'desktop section lede primitive is missing');

const assertMarkerOrder = (css, markers, stylesheet) => {
  let previousIndex = -1;
  for (const marker of markers) {
    const index = css.indexOf(marker);
    assert.notEqual(index, -1, `${stylesheet}: missing ${marker}`);
    assert.ok(index > previousIndex, `${stylesheet}: ${marker} is out of canonical order`);
    previousIndex = index;
  }
};

assertMarkerOrder(sharedCss, [
  '/* ===== Foundations and shared primitives ===== */',
  '/* ===== Shared page and section shell ===== */',
  '/* ===== Shared reveal and motion ===== */',
  '/* ===== Header and chapter navigation ===== */',
  '/* ===== Hero ===== */',
  '/* ===== Expertise ===== */',
  '/* ===== Projects ===== */',
  '/* ===== Approach ===== */',
  '/* ===== Innovation ===== */',
  '/* ===== About ===== */',
  '/* ===== Footer ===== */',
  '/* ===== Contact overlay ===== */',
  '/* ===== Research detail page ===== */'
], 'styles.css');

assertMarkerOrder(desktopCss, [
  '/* ===== Shared desktop primitives ===== */',
  '/* ===== Header and chapter navigation ===== */',
  '/* ===== Hero ===== */',
  '/* ===== Expertise ===== */',
  '/* ===== Projects ===== */',
  '/* ===== Approach ===== */',
  '/* ===== Innovation ===== */',
  '/* ===== About ===== */',
  '/* ===== Footer ===== */'
], 'styles-desktop.css');
