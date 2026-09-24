const assert = require('node:assert/strict');
const { start, scroll } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);

    const sectionTop = await page.locator('#innovation').evaluate(
      section => section.getBoundingClientRect().top + scrollY
    );
    await scroll(page, sectionTop + 100);

    const before = await page.evaluate(() => {
      const center = innerHeight / 2;
      return [...document.querySelectorAll('main > .section')]
        .find(section => {
          const rect = section.getBoundingClientRect();
          return rect.top <= center && rect.bottom >= center;
        })?.id;
    });
    assert.equal(before, 'innovation');

    await page.setViewportSize({ width: 980, height: 900 });
    await page.waitForTimeout(100);
    const narrowState = await page.evaluate(() => ({
      visibility: getComputedStyle(document.body).visibility,
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: innerHeight,
      scrollY,
      overlay: getComputedStyle(document.documentElement, '::after').content
    }));
    assert.equal(narrowState.visibility, 'hidden');
    assert.ok(narrowState.scrollHeight > narrowState.viewportHeight);
    assert.ok(narrowState.scrollY > 0);
    assert.equal(narrowState.overlay, '"Desktop preview requires at least 981px."');

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(100);

    const after = await page.evaluate(() => {
      const center = innerHeight / 2;
      return [...document.querySelectorAll('main > .section')]
        .find(section => {
          const rect = section.getBoundingClientRect();
          return rect.top <= center && rect.bottom >= center;
        })?.id;
    });
    assert.equal(after, before, `resize moved the viewport from ${before} to ${after}`);
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
