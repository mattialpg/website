const assert = require('node:assert/strict');
const { start } = require('./browser.cjs');

(async () => {
  const site = await start();
  try {
    const { page } = site;
    await page.goto(site.url, { waitUntil: 'domcontentloaded' });

    const footer = page.locator('#footer');
    assert.equal(await footer.count(), 1);
    assert.equal(await footer.locator('.footer-main').count(), 1);
    assert.equal((await footer.locator('.footer-intro h2').innerText()).trim(), 'A scientist-led company');
    assert.match(
      (await footer.locator('.footer-description').innerText()).trim(),
      /Kypsele Labs integrates molecular modelling, AI, bioinformatics and predictive toxicology/
    );
    assert.deepEqual(await footer.locator('.footer-chip').allInnerTexts(), [
      'Scientist-led',
      'Industry + academia',
      'Research consortia'
    ]);
    assert.equal((await footer.locator('.footer-contact-title').innerText()).trim(), 'Discuss a project');
    assert.equal((await footer.locator('.footer-contact-email').innerText()).trim(), 'hello@kypselelabs.com');
    assert.equal(await footer.locator('.footer-visual img').getAttribute('src'), 'pictures/web-pillar-01.png');
    assert.equal((await footer.locator('.footer-meta-item--location').innerText()).trim(), 'Europe-based');
    assert.equal((await footer.locator('.footer-meta-item--partner').innerText()).trim(), 'Independent computational R&D partner');
    assert.equal(await footer.locator('.footer-top-link').getAttribute('href'), '#home');
  } finally {
    await site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
