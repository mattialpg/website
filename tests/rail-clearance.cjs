const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'networkidle' });

    for (const width of [1321, 1440, 1535, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const boxes = await page.evaluate(() => {
        const rail = document.querySelector('.navigation-rail');
        const railLeft = rail.getBoundingClientRect().left;
        const railVisible = getComputedStyle(rail).display !== 'none';
        const contents = [...document.querySelectorAll('main > .section')].map(section => {
          const element = section.querySelector(':scope > .section-content.container');
          return { id: section.id, right: element.getBoundingClientRect().right };
        });
        const statsRight = document.querySelector('.about-stats').getBoundingClientRect().right;
        const navItemRight = Math.max(...[...document.querySelectorAll('.chapter-nav-item')]
          .map(item => item.getBoundingClientRect().right));
        return { railLeft, railVisible, contents, statsRight, navItemRight };
      });

      assert.ok(boxes.railVisible, `${width}px: navigation rail is hidden`);
      for (const content of boxes.contents) {
        assert.ok(
          content.right <= boxes.railLeft - 16,
          `${width}px: ${content.id} overlaps the rail: ${JSON.stringify(boxes)}`
        );
      }
      assert.ok(
        boxes.statsRight <= boxes.railLeft - 16,
        `${width}px: About stats overlap the rail: ${JSON.stringify(boxes)}`
      );
      assert.ok(
        boxes.navItemRight <= width - 16,
        `${width}px: chapter labels extend too close to the viewport edge: ${JSON.stringify(boxes)}`
      );
      const expertiseRight = boxes.contents.find(content => content.id === 'expertise').right;
      assert.ok(
        boxes.railLeft - expertiseRight >= 16 && boxes.railLeft - expertiseRight <= 24,
        `${width}px: Expertise-to-rail gap should stay between 16px and 24px: ${JSON.stringify(boxes)}`
      );
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
