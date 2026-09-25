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
          ids.indexOf('innovation') === ids.indexOf('approach') + 1;
      }),
      true
    );
    assert.equal(
      (await approach.locator('h2').innerText()).trim(),
      'From question to\nactionable insight'
    );
    assert.equal(
      (await approach.locator('.approach-subheading').innerText()).trim(),
      'Kypsele Labs works either as an independent computational R&D partner or as the computational component of multidisciplinary industrial, academic and European research programmes.'
    );
    assert.deepEqual(await approach.locator('.approach-step h3').allInnerTexts(), [
      'Define',
      'Design',
      'Model & analyse',
      'Interpret'
    ]);
    assert.deepEqual(await approach.locator('.approach-step p').allInnerTexts(), [
      'Understand the scientific question and objectives.',
      'Develop a tailored computational strategy.',
      'Run simulations, AI and data-driven analyses.',
      'Translate results into actionable insight.'
    ]);
    assert.deepEqual(await approach.locator('.approach-step-number').allInnerTexts(), [
      '01', '02', '03', '04'
    ]);
    assert.equal(await page.locator('.chapter-nav-item[data-chapter="approach"]').count(), 1);
    assert.equal(await approach.locator('a, button').count(), 0);
    assert.equal(await approach.locator('.approach-step-media').count(), 4);
    assert.equal(await approach.locator('.approach-placeholder').count(), 4);
    assert.equal((await approach.locator('.approach-outcomes-label').innerText()).trim(), 'WHAT THIS ENABLES');
    assert.deepEqual(await approach.locator('.approach-outcome h3').allInnerTexts(), [
      'Accelerate discovery',
      'Reduce uncertainty',
      'Design more safely'
    ]);
    assert.deepEqual(await approach.locator('.approach-outcome p').allInnerTexts(), [
      'Prioritise promising directions earlier in the research process.',
      'Support decisions with mechanistic and predictive evidence.',
      'Integrate performance, hazard and sustainability considerations earlier in R&D.'
    ]);

    const desktop = await page.evaluate(() => ({
      introDisplay: getComputedStyle(document.querySelector('.approach-intro')).display,
      stepsDisplay: getComputedStyle(document.querySelector('.approach-steps')).display,
      stepsColumns: getComputedStyle(document.querySelector('.approach-steps')).gridTemplateColumns.split(' ').length,
      outcomeColumns: getComputedStyle(document.querySelector('.approach-outcomes-list')).gridTemplateColumns.split(' ').length,
      viewportWidth: innerWidth
    }));
    assert.equal(desktop.introDisplay, 'grid');
    assert.equal(desktop.stepsDisplay, 'grid');
    assert.equal(desktop.stepsColumns, 4);
    assert.equal(desktop.outcomeColumns, 3);

    await page.evaluate(() => document.documentElement.classList.remove('desktop-debug-only'));
    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await page.evaluate(() => ({
      introDisplay: getComputedStyle(document.querySelector('.approach-intro')).display,
      stepsColumns: getComputedStyle(document.querySelector('.approach-steps')).gridTemplateColumns.split(' ').length,
      outcomeColumns: getComputedStyle(document.querySelector('.approach-outcomes-list')).gridTemplateColumns.split(' ').length,
      stepOpacity: getComputedStyle(document.querySelector('.approach-step')).opacity
    }));
    assert.equal(mobile.introDisplay, 'block');
    assert.equal(mobile.stepsColumns, 1);
    assert.equal(mobile.outcomeColumns, 1);
    assert.equal(mobile.stepOpacity, '1');
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
