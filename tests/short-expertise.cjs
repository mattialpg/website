const assert = require('node:assert/strict');
const { start, scroll } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.setViewportSize({ width: 1535, height: 1000 });
    await page.goto(site.url, { waitUntil: 'networkidle' });

    const expertiseTop = await page.locator('#expertise').evaluate(
      section => section.getBoundingClientRect().top + scrollY
    );
    await scroll(page, expertiseTop);
    await page.setViewportSize({ width: 1535, height: 592 });
    await page.waitForTimeout(200);

    const afterResize = await page.evaluate(() => {
      const heading = document.querySelector('#expertise .expertise-heading').getBoundingClientRect();
      const lastCard = document.querySelector('#expertise .expertise-item:last-child').getBoundingClientRect();
      const content = document.querySelector('#expertise .section-content');
      return {
        headingTop: heading.top,
        headingBottom: heading.bottom,
        lastCardBottom: lastCard.bottom,
        viewport: innerHeight,
        position: getComputedStyle(content).position
      };
    });
    assert.ok(
      afterResize.headingTop >= 0 &&
      afterResize.headingBottom <= afterResize.viewport &&
      afterResize.lastCardBottom <= afterResize.viewport,
      `Expertise content is clipped after resize: ${JSON.stringify(afterResize)}`
    );
    assert.equal(afterResize.position, 'sticky', 'Expertise should remain sticky after resize');

    await page.locator('[data-chapter="expertise"]').click();
    await page.waitForTimeout(1000);
    const atSectionStart = await page.evaluate(() => {
      const heading = document.querySelector('#expertise .expertise-heading').getBoundingClientRect();
      const lastCard = document.querySelector('#expertise .expertise-item:last-child').getBoundingClientRect();
      return { headingTop: heading.top, lastCardBottom: lastCard.bottom, viewport: innerHeight };
    });
    assert.ok(atSectionStart.headingTop >= 0, JSON.stringify(atSectionStart));
    assert.ok(
      atSectionStart.lastCardBottom <= atSectionStart.viewport,
      `Last card extends beyond the sticky viewport: ${JSON.stringify(atSectionStart)}`
    );

    const stickyHeadingTop = atSectionStart.headingTop;
    const shortSectionTop = await page.locator('#expertise').evaluate(
      section => section.getBoundingClientRect().top + scrollY
    );
    await scroll(page, shortSectionTop + 200);
    const pinnedHeadingTop = await page.locator('#expertise .expertise-heading').evaluate(
      heading => heading.getBoundingClientRect().top
    );
    assert.ok(
      Math.abs(pinnedHeadingTop - stickyHeadingTop) <= 2,
      `Expertise moved instead of sticking: ${stickyHeadingTop} -> ${pinnedHeadingTop}`
    );
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
