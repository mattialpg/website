const assert = require('node:assert/strict');
const { start, scroll } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'networkidle' });

    for (const [width, height] of [[1352, 607], [1535, 592], [1352, 500]]) {
      await page.setViewportSize({ width, height });
      for (const id of ['home', 'expertise', 'projects', 'approach', 'innovation', 'about']) {
        const top = await page.locator(`#${id}`).evaluate(section =>
          section.getBoundingClientRect().top + scrollY
        );
        await scroll(page, top);

        const bounds = await page.evaluate(id => {
          const section = document.getElementById(id);
          const layout = section.querySelector('.section-layout, .hero-content');
          const rect = layout.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, viewport: innerHeight };
        }, id);
        assert.ok(
          bounds.top >= 12 && bounds.bottom <= bounds.viewport - 12,
          `${width}x${height} ${id} does not fit: ${JSON.stringify(bounds)}`
        );
      }
    }

    for (const id of ['expertise', 'projects', 'approach', 'innovation', 'about']) {
      await page.setViewportSize({ width: 1352, height: 900 });
      const top = await page.locator(`#${id}`).evaluate(section =>
        section.getBoundingClientRect().top + scrollY
      );
      await scroll(page, top);
      const beforeResize = await page.evaluate(() =>
        document.querySelector('.chapter-nav-item.active')?.dataset.chapter
      );
      assert.equal(beforeResize, id, `Could not reach ${id} before resize`);
      await page.setViewportSize({ width: 1352, height: 607 });
      await page.waitForTimeout(200);

      const afterResize = await page.evaluate(id => {
        const section = document.getElementById(id);
        const rect = section.querySelector('.section-layout').getBoundingClientRect();
        return {
          active: document.querySelector('.chapter-nav-item.active')?.dataset.chapter,
          top: rect.top,
          bottom: rect.bottom,
          viewport: innerHeight
        };
      }, id);
      assert.equal(afterResize.active, id, `Resize lost ${id}: ${JSON.stringify(afterResize)}`);
      assert.ok(
        afterResize.top >= 12 && afterResize.bottom <= afterResize.viewport - 12,
        `Resized ${id} does not fit: ${JSON.stringify(afterResize)}`
      );
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
