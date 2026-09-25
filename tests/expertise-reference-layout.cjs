const assert = require('node:assert/strict');
const { start, scroll } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.setViewportSize({ width: 1535, height: 900 });
    await page.goto(site.url, { waitUntil: 'networkidle' });

    const expected = [
      {
        image: 'pictures/web-pillar-01.png',
        title: 'Molecular modelling & simulation',
        description: 'Physics-based modelling of molecular interactions, dynamics and mechanisms across biological and material systems.',
        tags: ['Drug discovery', 'MD & free energy', 'Advanced materials'],
      },
      {
        image: 'pictures/web-pillar-02.png',
        title: 'AI, cheminformatics & bioinformatics',
        description: 'AI and data-driven methods for prediction, prioritisation and integration of complex chemical and biological data.',
        tags: ['QSAR & property prediction', 'Biomarker discovery', 'Omics & genomics'],
      },
      {
        image: 'pictures/web-pillar-03.png',
        title: 'Predictive toxicology & safety',
        description: 'Predictive modelling to assess human and environmental safety and support safer chemical, product and material design.',
        tags: ['ADMET & toxicology', 'Ecotoxicity modelling', 'Chemical safety & SSbD'],
      },
    ];

    const cards = await page.locator('#expertise .expertise-item').evaluateAll(elements =>
      elements.map(card => ({
        image: card.querySelector('img').getAttribute('src'),
        title: card.querySelector('h3')?.textContent.trim(),
        description: card.querySelector('.expertise-item-copy p')?.textContent.trim(),
        tags: [...card.querySelectorAll('.expertise-tag')].map(tag => tag.textContent.trim()),
      }))
    );
    assert.deepEqual(cards, expected, 'Reuse the first three cards and images with the reference copy');

    for (const [width, height] of [[1535, 900], [1352, 607], [1024, 700]]) {
      await page.setViewportSize({ width, height });
      const top = await page.locator('#expertise').evaluate(section => section.getBoundingClientRect().top + scrollY);
      await scroll(page, top);
      await page.waitForTimeout(1800);
      const geometry = await page.evaluate(() => {
        const section = document.getElementById('expertise');
        const layout = section.querySelector('.expertise-layout').getBoundingClientRect();
        const rail = document.querySelector('.navigation-rail');
        return {
          viewportHeight: innerHeight,
          viewportWidth: innerWidth,
          layoutTop: layout.top,
          layoutBottom: layout.bottom,
          gridColumns: getComputedStyle(section.querySelector('.expertise-grid'))
            .gridTemplateColumns.split(' ').filter(Boolean).length,
          railLeft: getComputedStyle(rail).display === 'none' ? null : rail.getBoundingClientRect().left,
          cards: [...section.querySelectorAll('.expertise-item')].map(card => {
            const box = card.getBoundingClientRect();
            const media = card.querySelector('.expertise-media-frame').getBoundingClientRect();
            const content = card.querySelector('.expertise-item-content').getBoundingClientRect();
            const tags = card.querySelector('.expertise-tags').getBoundingClientRect();
            return { left: box.left, right: box.right, top: box.top, bottom: box.bottom,
              mediaTop: media.top, mediaBottom: media.bottom,
              contentTop: content.top, contentBottom: content.bottom,
              tagsTop: tags.top, tagsBottom: tags.bottom };
          }),
        };
      });
      assert.equal(geometry.gridColumns, 3,
        `${width}x${height}: Expertise should use three desktop columns`);
      assert.ok(geometry.layoutTop >= 0 && geometry.layoutBottom <= height,
        `${width}x${height}: Expertise does not fit: ${JSON.stringify(geometry)}`);
      const firstCardWidth = geometry.cards[0].right - geometry.cards[0].left;
      geometry.cards.forEach((card, index) => {
        assert.ok(card.left >= 0 && card.right <= width && card.tagsBottom <= card.bottom - 4,
          `${width}x${height}: card ${index + 1} overflows: ${JSON.stringify(card)}`);
        assert.ok(Math.abs((card.right - card.left) - firstCardWidth) <= 1,
          `${width}x${height}: cards should have equal widths`);
        if (geometry.railLeft !== null) assert.ok(card.right < geometry.railLeft,
          `${width}x${height}: card ${index + 1} overlaps rail`);
        assert.ok(Math.abs(card.top - geometry.cards[0].top) <= 1,
          `${width}x${height}: cards should share a row`);
        assert.ok(card.mediaTop >= card.top && card.mediaBottom <= card.contentTop + 1,
          `${width}x${height}: card ${index + 1} should place media above content`);
        assert.ok(card.mediaBottom - card.mediaTop >= (card.bottom - card.top) * 0.5,
          `${width}x${height}: card ${index + 1} media should occupy at least half the card`);
      });
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
