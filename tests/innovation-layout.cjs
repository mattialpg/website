const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'domcontentloaded' });

    assert.equal(
      (await page.locator('.innovation-heading').innerText()).trim(),
      'Ideas that\nmake a difference.'
    );
    assert.equal(
      (await page.locator('.innovation-subheading').innerText()).trim(),
      'Our work contributes to healthier lives, a more sustainable future and a deeper understanding of the molecular world.'
    );
    assert.deepEqual(await page.locator('.innovation-card h3').allInnerTexts(), [
      'Healthier lives',
      'Sustainable innovation',
      'Deeper knowledge'
    ]);
    assert.deepEqual(await page.locator('.innovation-card p').allInnerTexts(), [
      'Accelerating the discovery of safer and more effective therapeutics.',
      'Supporting environmentally responsible solutions through molecular design.',
      'Revealing complexity across biological and chemical systems.'
    ]);
    assert.equal(await page.locator('.innovation-node').count(), 3);
    assert.equal(await page.locator('.innovation-node svg').count(), 0);
    assert.equal(await page.locator('.innovation-number').count(), 0);
    assert.equal(await page.locator('.innovation-visual img').count(), 1);
    assert.equal(await page.locator('.innovation-visual img').getAttribute('src'), 'pictures/innov-01.png');
    assert.ok(await page.locator('.innovation-visual img').evaluate(image => image.complete && image.naturalWidth > 0));
    assert.equal(
      await page.locator('.innovation-banner-copy').innerText(),
      'Computational science\nfor a more resilient tomorrow.'
    );

    const revealOrder = await page.evaluate(() => {
      const section = document.querySelector('#innovation');
      section.classList.add('is-content-visible');
      const rows = [...section.querySelectorAll('.innovation-row')];
      const delayInMs = element => {
        const delay = getComputedStyle(element).animationDelay;
        return delay.endsWith('ms') ? parseFloat(delay) : parseFloat(delay) * 1000;
      };
      const visual = section.querySelector('.innovation-visual');
      return {
        visualIsRevealItem: visual.classList.contains('section-reveal-item'),
        delays: [...rows, visual].map(delayInMs)
      };
    });
    assert.equal(revealOrder.visualIsRevealItem, true);
    assert.ok(revealOrder.delays.every((delay, index, delays) => index === 0 || delay > delays[index - 1]));

    const desktop = await page.evaluate(() => {
      const columns = selector => getComputedStyle(document.querySelector(selector)).gridTemplateColumns.split(' ').length;
      const list = document.querySelector('.innovation-list').getBoundingClientRect();
      const visual = document.querySelector('.innovation-visual');
      return {
        introDisplay: getComputedStyle(document.querySelector('.innovation-intro')).display,
        introColumns: columns('.innovation-intro'),
        listColumns: columns('.innovation-list'),
        visualTop: visual.getBoundingClientRect().top,
        listBottom: list.bottom,
        imageFit: getComputedStyle(visual.querySelector('img')).objectFit,
        imageOverflow: getComputedStyle(visual).overflow,
        iconPlaceholder: getComputedStyle(document.querySelector('.innovation-node'), '::after').content
      };
    });
    assert.equal(desktop.introDisplay, 'grid');
    assert.equal(desktop.introColumns, 2);
    assert.equal(desktop.listColumns, 3);
    assert.ok(desktop.visualTop > desktop.listBottom);
    assert.equal(desktop.imageFit, 'cover');
    assert.equal(desktop.imageOverflow, 'hidden');
    assert.equal(desktop.iconPlaceholder, '"Icon"');

    await page.evaluate(() => document.documentElement.classList.remove('desktop-debug-only'));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const innovationTop = await page.locator('#innovation').evaluate(
      section => section.getBoundingClientRect().top + scrollY
    );
    await page.evaluate(top => window.scrollTo(0, top), innovationTop);
    await page.waitForTimeout(150);
    const mobile = await page.evaluate(() => ({
      introDisplay: getComputedStyle(document.querySelector('.innovation-intro')).display,
      listColumns: getComputedStyle(document.querySelector('.innovation-list')).gridTemplateColumns.split(' ').length,
      visualHeight: document.querySelector('.innovation-visual').getBoundingClientRect().height,
      rowOpacity: getComputedStyle(document.querySelector('.innovation-row')).opacity,
      visualOpacity: getComputedStyle(document.querySelector('.innovation-visual')).opacity
    }));
    assert.equal(mobile.introDisplay, 'block');
    assert.equal(mobile.listColumns, 1);
    assert.ok(mobile.visualHeight > 0);
    assert.equal(mobile.rowOpacity, '1');
    assert.equal(mobile.visualOpacity, '1');
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
