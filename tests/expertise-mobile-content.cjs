const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'networkidle' });
    for (const width of [390, 768, 980]) {
      await page.setViewportSize({ width, height: 844 });
      const cards = await page.locator('#expertise .expertise-item').evaluateAll(elements =>
        elements.map(card => {
          const box = card.getBoundingClientRect();
          const paragraph = card.querySelector('p').getBoundingClientRect();
          const tags = card.querySelector('.expertise-tags');
          const tagBox = tags.getBoundingClientRect();
          return { cardBottom: box.bottom, paragraphBottom: paragraph.bottom,
            tagsBottom: tagBox.bottom, tagsRight: tagBox.right,
            cardRight: box.right, listStyle: getComputedStyle(tags).listStyleType };
        })
      );
      assert.equal(cards.length, 3);
      cards.forEach((card, index) => {
        assert.ok(card.paragraphBottom <= card.cardBottom - 8,
          `${width}px: paragraph ${index + 1} is clipped: ${JSON.stringify(card)}`);
        assert.ok(card.tagsBottom <= card.cardBottom - 8 && card.tagsRight <= card.cardRight,
          `${width}px: topic labels ${index + 1} are clipped: ${JSON.stringify(card)}`);
        assert.equal(card.listStyle, 'none', `${width}px: topic labels should not be a bulleted list`);
      });
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
