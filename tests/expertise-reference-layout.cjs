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
        description: 'Atomistic and multiscale modelling to understand molecular behaviour and guide design.',
        tags: ['Docking & MD', 'Free energy methods', 'Mechanistic insight'],
      },
      {
        image: 'pictures/web-pillar-02.png',
        title: 'AI, cheminformatics & bioinformatics',
        description: 'Machine learning and data-driven methods to extract insight from chemical and biological data.',
        tags: ['QSAR & ML', 'Omics analysis', 'Chemical-space exploration'],
      },
      {
        image: 'pictures/web-pillar-03.png',
        title: 'Predictive toxicology & safety',
        description: 'In silico approaches to anticipate biological activity, liability and environmental impact.',
        tags: ['Toxicity prediction', 'ADME & exposure', 'Environmental risk'],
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
      const geometry = await page.evaluate(() => {
        const section = document.getElementById('expertise');
        const layout = section.querySelector('.expertise-layout').getBoundingClientRect();
        const rail = document.querySelector('.navigation-rail');
        return {
          viewportHeight: innerHeight,
          viewportWidth: innerWidth,
          layoutTop: layout.top,
          layoutBottom: layout.bottom,
          railLeft: getComputedStyle(rail).display === 'none' ? null : rail.getBoundingClientRect().left,
          cards: [...section.querySelectorAll('.expertise-item')].map(card => {
            const box = card.getBoundingClientRect();
            const media = card.querySelector('.expertise-media-frame').getBoundingClientRect();
            const content = card.querySelector('.expertise-item-content').getBoundingClientRect();
            const tags = card.querySelector('.expertise-tags').getBoundingClientRect();
            return { left: box.left, right: box.right, top: box.top, bottom: box.bottom,
              mediaLeft: media.left, mediaRight: media.right,
              contentLeft: content.left, contentRight: content.right,
              tagsTop: tags.top, tagsBottom: tags.bottom };
          }),
        };
      });
      assert.ok(geometry.layoutTop >= 0 && geometry.layoutBottom <= height,
        `${width}x${height}: Expertise does not fit: ${JSON.stringify(geometry)}`);
      geometry.cards.forEach((card, index) => {
        assert.ok(card.left >= 0 && card.right <= width && card.tagsBottom <= card.bottom - 4,
          `${width}x${height}: card ${index + 1} overflows: ${JSON.stringify(card)}`);
        if (geometry.railLeft !== null) assert.ok(card.right < geometry.railLeft,
          `${width}x${height}: card ${index + 1} overlaps rail`);
        if (index % 2 === 0) assert.ok(card.mediaRight <= card.contentLeft + 2,
          `${width}x${height}: card ${index + 1} image should be left`);
        else assert.ok(card.contentRight <= card.mediaLeft + 2,
          `${width}x${height}: card ${index + 1} image should be right`);
        if (index > 0) assert.ok(geometry.cards[index - 1].bottom < card.top,
          `${width}x${height}: cards should be separate stacked rows`);
      });
    }
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
