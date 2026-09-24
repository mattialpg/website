const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'networkidle' });
    await page.setViewportSize({ width: 1352, height: 900 });
    const desktopHeroPosition = await page.locator('.hero').evaluate(element =>
      getComputedStyle(element).backgroundPosition
    );

    for (const [width, height] of [[390, 844], [980, 607], [981, 607], [1320, 607], [1321, 607], [1496, 577], [1352, 900]]) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(() => {
        const mobileSheet = [...document.styleSheets].find(sheet => sheet.href?.endsWith('/styles-mobile.css'));
        const unscopedMobileRules = [...mobileSheet.cssRules]
          .filter(rule => rule.type === CSSRule.STYLE_RULE).length;
        const activeMobileRules = [...mobileSheet.cssRules]
          .filter(rule => rule.conditionText && matchMedia(rule.conditionText).matches)
          .map(rule => rule.conditionText);
        return {
          unscopedMobileRules,
          activeMobileRules,
          heroPosition: getComputedStyle(document.querySelector('.hero')).backgroundPosition,
          cardHeight: document.querySelector('.expertise-item').getBoundingClientRect().height,
        };
      });

      assert.equal(result.unscopedMobileRules, 0, 'mobile stylesheet contains rules that apply at desktop widths');
      if (width <= 980) {
        assert.ok(result.activeMobileRules.length > 0, `${width}x${height}: mobile stylesheet is inactive`);
        assert.equal(result.cardHeight, width <= 680 ? 228 : 266, `${width}x${height}: mobile cards changed size`);
      } else {
        assert.deepEqual(result.activeMobileRules, [], `${width}x${height}: mobile stylesheet affects desktop`);
        assert.equal(result.heroPosition, desktopHeroPosition, `${width}x${height}: desktop hero position is overridden`);
        if (height === 577) {
          assert.ok(result.cardHeight < 220, `${width}x${height}: desktop cards cannot shrink: ${JSON.stringify(result)}`);
        }
      }
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
