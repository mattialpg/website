const assert = require('node:assert/strict');
const { start, scroll } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.setViewportSize({ width: 1352, height: 900 });
    await page.goto(site.url, { waitUntil: 'networkidle' });

    const projectsTop = await page.locator('#projects').evaluate(section =>
      section.getBoundingClientRect().top + scrollY
    );
    await scroll(page, projectsTop);

    // A resize queues anchor restoration; a new navigation in the same frame
    // must take precedence over that older request.
    await page.evaluate(() => {
      window.dispatchEvent(new Event('resize'));
      const approach = document.getElementById('approach');
      const approachTop = approach.getBoundingClientRect().top + scrollY;
      if (typeof lenis !== 'undefined' && lenis) lenis.scrollTo(approachTop, { immediate: true });
      else window.scrollTo(0, approachTop);
    });
    await page.waitForFunction(() => !restoringDesktopViewportAnchor && scrollFrame === null);

    const state = await page.evaluate(() => {
      const center = innerHeight / 2;
      const current = [...document.querySelectorAll('main > .section')].find(section => {
        const rect = section.getBoundingClientRect();
        return rect.top <= center && rect.bottom >= center;
      });
      return {
        active: document.querySelector('.chapter-nav-item.active')?.dataset.chapter,
        center: current?.id,
        restoring: restoringDesktopViewportAnchor,
        pendingScrollFrame: scrollFrame,
        anchor: desktopViewportAnchor,
      };
    });
    assert.equal(state.center, 'approach', `stale resize restoration moved the viewport: ${JSON.stringify(state)}`);
    assert.equal(state.active, 'approach', `navigation rail did not follow the new section: ${JSON.stringify(state)}`);

    // The resize event may itself arrive after the new scroll has happened.
    await page.evaluate(() => {
      const projects = document.getElementById('projects');
      lenis.resize();
      lenis.scrollTo(projects.getBoundingClientRect().top + scrollY, { immediate: true });
      desktopViewportAnchor = { id: 'approach', progress: 0.5 };
      window.dispatchEvent(new Event('resize'));
    });
    await page.waitForFunction(() => !restoringDesktopViewportAnchor && scrollFrame === null);
    const lateResize = await page.evaluate(() => ({
      center: [...chapterSections].find(section => {
        const rect = section.getBoundingClientRect();
        return rect.top <= innerHeight / 2 && rect.bottom >= innerHeight / 2;
      })?.id,
      active: document.querySelector('.chapter-nav-item.active')?.dataset.chapter,
    }));
    assert.equal(lateResize.center, 'projects', `late resize used a stale anchor: ${JSON.stringify(lateResize)}`);
    assert.equal(lateResize.active, 'projects', `late resize left the rail stale: ${JSON.stringify(lateResize)}`);
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
