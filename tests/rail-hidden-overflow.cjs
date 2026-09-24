const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'networkidle' });

    for (const width of [981, 1024, 1200, 1320]) {
      await page.setViewportSize({ width, height: 600 });
      const geometry = await page.evaluate(() => {
        const stats = document.querySelector('.about-stats').getBoundingClientRect();
        const content = document.querySelector('#about .section-content').getBoundingClientRect();
        return {
          viewport: innerWidth,
          pageWidth: document.documentElement.scrollWidth,
          statsLeft: stats.left,
          statsRight: stats.right,
          contentLeft: content.left,
          contentRight: content.right,
        };
      });

      assert.ok(geometry.pageWidth <= width, `${width}px: page overflows: ${JSON.stringify(geometry)}`);
      assert.ok(
        geometry.statsLeft >= geometry.contentLeft - 1 &&
        geometry.statsRight <= geometry.contentRight + 1,
        `${width}px: About stats exceed their container: ${JSON.stringify(geometry)}`
      );
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
