const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'domcontentloaded' });

    const approach = page.locator('#approach');
    assert.equal(await approach.count(), 1);
    assert.equal(
      await page.locator('main > .section').evaluateAll(sections => {
        const ids = sections.map(section => section.id);
        return ids.indexOf('approach') === ids.indexOf('projects') + 1 &&
          ids.indexOf('innovation') === ids.indexOf('approach') + 1 &&
          ids.indexOf('about') === ids.indexOf('innovation') + 1;
      }),
      true
    );
    assert.equal(
      (await approach.locator('h2').innerText()).trim(),
      'A clear path\nfrom question to impact.'
    );
    assert.equal(
      (await approach.locator('.approach-subheading').innerText()).trim(),
      'We follow a flexible, evidence-driven process tailored to each challenge, integrating expert knowledge, advanced computation and iterative validation.'
    );
    assert.deepEqual(await approach.locator('.approach-step h3').allInnerTexts(), [
      'Understand',
      'Model',
      'Validate',
      'Translate'
    ]);
    assert.deepEqual(await approach.locator('.approach-step p').allInnerTexts(), [
      'Define the scientific question and project goals.',
      'Combine complementary methods and data sources.',
      'Assess, refine and benchmark solutions.',
      'Deliver actionable insights and scalable results.'
    ]);
    assert.deepEqual(await approach.locator('.approach-step-number').allInnerTexts(), [
      '01', '02', '03', '04'
    ]);
    assert.equal(await page.locator('.chapter-nav-item[data-chapter="approach"]').count(), 1);
    assert.equal(await approach.locator('a, button').count(), 0);
    assert.equal(await approach.locator('.approach-art').getAttribute('src'), 'pictures/web-pillar-04.png');
    assert.ok(await approach.locator('.approach-art').evaluate(image => image.complete && image.naturalWidth > 0));

    const desktop = await page.evaluate(() => ({
      introDisplay: getComputedStyle(document.querySelector('.approach-intro')).display,
      stepsDisplay: getComputedStyle(document.querySelector('.approach-steps')).display,
      artRight: document.querySelector('.approach-art').getBoundingClientRect().right,
      viewportWidth: innerWidth
    }));
    assert.equal(desktop.introDisplay, 'grid');
    assert.equal(desktop.stepsDisplay, 'grid');
    assert.ok(desktop.artRight <= desktop.viewportWidth + 1);

    await page.evaluate(() => document.documentElement.classList.remove('desktop-debug-only'));
    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await page.evaluate(() => ({
      introDisplay: getComputedStyle(document.querySelector('.approach-intro')).display,
      stepsColumns: getComputedStyle(document.querySelector('.approach-steps')).gridTemplateColumns.split(' ').length,
      stepOpacity: getComputedStyle(document.querySelector('.approach-step')).opacity
    }));
    assert.equal(mobile.introDisplay, 'block');
    assert.equal(mobile.stepsColumns, 1);
    assert.equal(mobile.stepOpacity, '1');
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
