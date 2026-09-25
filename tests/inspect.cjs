const { start, scroll } = require('./browser.cjs');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const site = await start();
  const { page } = site;
  const output = path.resolve('tests/results/original');
  fs.mkdirSync(output, { recursive: true });
  const observations = [];
  try {
    await page.goto(site.url, { waitUntil: 'networkidle' });
    for (const [width, height, motion] of [[1440,900,'no-preference'],[1024,768,'no-preference'],[768,1024,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: motion });
      await scroll(page, 0);
      await page.waitForTimeout(1200);
      for (const id of ['home','expertise','research','innovation','projects','about']) {
        const top = await page.evaluate(id => {
          const element = document.querySelector(id === 'about' ? '.footer-placeholder' : '#' + id);
          return element.getBoundingClientRect().top + scrollY;
        }, id);
        await scroll(page, top);
        await page.waitForTimeout(2200);
        const state = await page.evaluate(id => {
          const element = document.getElementById(id) || document.querySelector('.footer');
          const rect = element.getBoundingClientRect();
          const selectors = ['.section-body','.innovation-main','.research-heading-title','.hero-heading','.footer-intro','.footer-meta','.footer-cta'];
          return { scroll: scrollY, overflow: document.documentElement.scrollWidth - innerWidth, section: { top:rect.top,bottom:rect.bottom }, children: selectors.flatMap(selector => [...element.querySelectorAll(selector)].map(child => {
            const r = child.getBoundingClientRect(), style = getComputedStyle(child);
            return { selector, top:r.top,bottom:r.bottom,left:r.left,right:r.right, height:r.height, scrollHeight:child.scrollHeight, opacity:style.opacity, mask:style.maskImage };
          })) };
        }, id);
        observations.push({ width,height,motion,id,...state });
        await page.screenshot({ path: path.join(output, `${width}-${height}-${motion}-${id}.png`) });
      }
    }
    fs.writeFileSync(path.join(output, 'observations.json'), JSON.stringify({ observations, errors:site.errors, failedRequests:site.failedRequests }, null, 2));
    console.log(JSON.stringify({ observations, errors:site.errors, failedRequests:site.failedRequests }));
  } finally { await site.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
