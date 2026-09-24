const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { start, scroll } = require('./browser.cjs');
const stage = process.argv[2] || 'all';
const root = path.resolve(process.argv[3] || '.');
const label = process.argv[4] || stage;
const results = [];

(async () => {
  const site = await start(root);
  const { page } = site;
  const output = path.resolve('tests/results', label);
  fs.mkdirSync(output, { recursive: true });
  const test = async (name, fn) => {
    try { await fn(); results.push({ name, pass: true }); console.log('PASS ' + name); }
    catch (error) {
      results.push({ name, pass: false, error: error.message });
      console.log('FAIL ' + name + ': ' + error.message);
      await page.screenshot({ path: path.join(output, name.replace(/[^a-z0-9]+/gi, '-') + '.png') });
    }
    finally { await page.emulateMedia({ reducedMotion:'no-preference' }); await page.setViewportSize({ width:1440,height:900 }); }
  };
  const sectionTop = id => page.evaluate(id => {
    const el = document.querySelector(id === 'footer' ? '.footer-placeholder' : '#' + id);
    return el.getBoundingClientRect().top + scrollY;
  }, id);
  const visit = async (id, delay = 1900) => { await scroll(page, await sectionTop(id)); await page.waitForTimeout(delay); };
  const opacity = selector => page.locator(selector).first().evaluate(el => {
    let value = 1;
    for (let node = el; node; node = node.parentElement) value *= Number(getComputedStyle(node).opacity);
    return value;
  });
  const bounds = selector => page.locator(selector).first().boundingBox();
  try {
    await page.goto(site.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    await test('desktop debug gate hides narrow viewports', async () => {
      await page.setViewportSize({ width:980,height:900 });
      assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).visibility), 'hidden');
      assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el, '::after').content), '"Desktop preview requires at least 981px."');
      await page.setViewportSize({ width:981,height:900 });
      assert.notEqual(await page.locator('body').evaluate(el => getComputedStyle(el).visibility), 'hidden');
      await page.locator('html').evaluate(el => el.classList.remove('desktop-debug-only'));
    });
    await test('baseline sections and hero load', async () => {
      assert.equal(await page.locator('main > section').count(), 6);
      assert.equal(await page.locator('#expertise').count(), 1);
      assert.equal(await page.locator('[data-chapter="expertise"]').getAttribute('href'), '#expertise');
      assert.equal(await page.locator('.projects-slide').count(), 18);
      assert.equal(await page.locator('.research-detail').count(), 4);
      assert.equal(await page.locator('.research-card-info').count(), 4);
      assert.ok(await opacity('.hero-content') > .99);
      assert.ok(await page.locator('.hero').evaluate(el => getComputedStyle(el).backgroundImage.includes('bg-01.png')));
    });
    await test('hero title and subheading scale with viewport width', async () => {
      const sizes = {};
      for (const width of [1024, 1440, 1880]) {
        await page.setViewportSize({ width, height: 900 });
        sizes[width] = await page.evaluate(() => ({
          title: parseFloat(getComputedStyle(document.querySelector('.hero-title')).fontSize),
          subheading: parseFloat(getComputedStyle(document.querySelector('.hero-subheading')).fontSize)
        }));
      }
      assert.ok(sizes[1880].title > sizes[1024].title, JSON.stringify(sizes));
      assert.ok(sizes[1880].subheading > sizes[1024].subheading, JSON.stringify(sizes));
    });
    await test('hero title fits within responsive hero content', async () => {
      for (const width of [1024,1440,1880]) {
        await page.setViewportSize({ width,height:900 });
        const bounds = await page.evaluate(() => {
          const title = document.querySelector('.hero-title');
          const wrapper = document.querySelector('.hero-content').getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(title);
          const lines = [...range.getClientRects()];
          return { wrapperRight:wrapper.right, textRight:Math.max(...lines.map(line => line.right)) };
        });
        assert.ok(bounds.textRight <= bounds.wrapperRight + 1, `${width}px: ${JSON.stringify(bounds)}`);
      }
    });
    await test('baseline slow fast and reverse wheel scrolling', async () => {
      await scroll(page, 0);
      await page.mouse.move(600, 450);
      for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 80); await page.waitForTimeout(50); }
      await page.waitForTimeout(600);
      const slow = await page.evaluate(() => scrollY);
      assert.ok(slow > 300);
      await page.mouse.wheel(0, 2400); await page.waitForTimeout(1000);
      const fast = await page.evaluate(() => scrollY);
      assert.ok(fast > slow + 1500);
      await page.mouse.wheel(0, -1800); await page.waitForTimeout(1000);
      assert.ok(await page.evaluate(() => scrollY) < fast - 1000);
    });
    await test('baseline every desktop section reveals and navigation works', async () => {
      for (const id of ['expertise','research','innovation','projects','approach','footer','home']) {
        await page.locator(`[data-chapter="${id}"]`).click();
        await page.waitForTimeout(3100);
        const target = await sectionTop(id);
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - target) < 3, id);
        if (!['home','footer'].includes(id)) assert.ok(await opacity('#' + id + ' .section-body') > .99, id);
      }
    });
    await test('baseline carousel buttons keyboard thumbnails and drag', async () => {
      await visit('projects');
      await page.locator('[data-projects-next]').click(); await page.waitForTimeout(800);
      assert.equal(await page.locator('.projects-slide[aria-hidden="false"]').getAttribute('id'), 'projects-slide-1');
      await page.locator('[data-projects-rail]').focus(); await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(800);
      assert.equal(await page.locator('.projects-slide[aria-hidden="false"]').getAttribute('id'), 'projects-slide-2');
      await page.locator('[data-projects-thumbnail="2"]').focus(); await page.keyboard.press('End');
      await page.waitForTimeout(900);
      assert.ok(await page.locator('[data-projects-next]').isDisabled());
      await page.keyboard.press('Home'); await page.waitForTimeout(900);
      assert.ok(await page.locator('[data-projects-prev]').isDisabled());
      const rail = await bounds('[data-projects-rail]');
      await page.mouse.move(rail.x + rail.width * .8, rail.y + rail.height / 2);
      await page.mouse.down(); await page.mouse.move(rail.x + rail.width * .2, rail.y + rail.height / 2, { steps: 8 }); await page.mouse.up();
      await page.waitForTimeout(900);
      assert.equal(await page.locator('.projects-slide[aria-hidden="false"]').getAttribute('id'), 'projects-slide-1');
    });
    await test('all shared cards highlight borders on hover', async () => {
      for (const [section, selector] of [
        ['research', '.research-detail'],
        ['expertise', '.expertise-item'],
        ['innovation', '.innovation-main > .card']
      ]) {
        await visit(section, 0);
        const card = page.locator(selector).first();
        await card.hover();
        await page.waitForTimeout(200);
        const highlighted = await card.evaluate(el => {
          const probe = document.createElement('div');
          probe.style.borderColor = 'var(--accentColor-default)';
          document.body.append(probe);
          const accent = getComputedStyle(probe).borderTopColor;
          probe.remove();
          return getComputedStyle(el).borderTopColor === accent;
        });
        assert.ok(highlighted, `${selector} should use the accent border`);
      }
      await page.setViewportSize({ width:768, height:900 });
      await visit('research', 0);
      const mobileCard = page.locator('.research-mobile-card').first();
      await mobileCard.hover();
      await page.waitForTimeout(200);
      const mobileHighlighted = await mobileCard.evaluate(el => {
        const probe = document.createElement('div');
        probe.style.borderColor = 'var(--accentColor-default)';
        document.body.append(probe);
        const accent = getComputedStyle(probe).borderTopColor;
        probe.remove();
        return getComputedStyle(el).borderTopColor === accent;
      });
      assert.ok(mobileHighlighted, 'mobile research card should use the accent border');
    });
    await test('research action uses animated double chevron', async () => {
      const action = page.locator('.research-card-action').first();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(100);
      assert.equal(await action.evaluate(el => getComputedStyle(el).width), '32px');
      assert.equal(await action.evaluate(el => getComputedStyle(el).height), '32px');
      assert.ok(await action.evaluate(el => {
        const actionRect = el.getBoundingClientRect();
        const iconRect = el.querySelector('.double-chevron').getBoundingClientRect();
        return Math.abs((actionRect.left + actionRect.width / 2) - (iconRect.left + iconRect.width / 2)) < 1.5
          && Math.abs((actionRect.top + actionRect.height / 2) - (iconRect.top + iconRect.height / 2)) < 1.5;
      }));
      assert.ok(await action.evaluate(el => {
        const circle = el.getBoundingClientRect();
        const paths = [...el.querySelectorAll('.chevron path')].map(path => path.getBoundingClientRect());
        const bounds = paths.reduce((result, path) => ({
          left: Math.min(result.left, path.left),
          top: Math.min(result.top, path.top),
          right: Math.max(result.right, path.right),
          bottom: Math.max(result.bottom, path.bottom)
        }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
        return Math.abs((circle.left + circle.width / 2) - ((bounds.left + bounds.right) / 2) + 1) < 0.5
          && Math.abs((circle.top + circle.height / 2) - ((bounds.top + bounds.bottom) / 2)) < 0.5
          && bounds.right - bounds.left <= 14;
      }));
      assert.equal(await action.locator('.double-chevron').count(), 1);
      assert.equal(await action.locator('.chevron').count(), 1);
      assert.equal(await action.locator('.chevron--grey').count(), 0);
      assert.equal(await action.locator('.chevron--white').evaluate(el => getComputedStyle(el).animationName), 'none');
      assert.ok(await action.locator('.chevron--white').evaluate(el => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--fgColor-muted)';
        document.body.append(probe);
        const expected = getComputedStyle(probe).color;
        probe.remove();
        return getComputedStyle(el).color === expected;
      }));
      await page.locator('.research-detail').first().hover();
      await page.waitForTimeout(250);
      assert.equal(await action.locator('.chevron--white').evaluate(el => getComputedStyle(el).animationName), 'chevron-cycle');
      assert.equal(await action.locator('.chevron--white').evaluate(el => getComputedStyle(el).animationDuration), '2.5s');
      assert.equal(await action.evaluate(el => getComputedStyle(el).borderTopColor), 'rgb(72, 189, 163)');
      assert.equal(await action.locator('.chevron--white').evaluate(el => getComputedStyle(el).color), 'rgb(72, 189, 163)');
    });
    await test('research cards open detail pages', async () => {
      await visit('research');
      const card = page.locator('.research-detail').first();
      const link = card.locator('xpath=ancestor::a[1]');
      assert.equal(await link.getAttribute('href'), 'research-detail.html?topic=drug-discovery');
      assert.equal(await link.getAttribute('target'), '_blank');
      const popupPromise = page.waitForEvent('popup');
      await card.click({ position: { x: 100, y: 100 } });
      const detail = await popupPromise;
      try {
        await detail.waitForLoadState('domcontentloaded');
        assert.equal(new URL(detail.url()).pathname, '/research-detail.html');
        assert.equal(await detail.locator('h1').textContent(), 'Drug discovery');
      } finally {
        await detail.close();
      }
    });
    await test('expertise links use static Mingcute arrows', async () => {
      await visit('expertise');
      assert.equal(await page.locator('.expertise-link').count(), 4);
      assert.equal(await page.locator('.expertise-link .expertise-arrow').count(), 4);
      assert.equal(await page.locator('.expertise-link .expertise-arrow path').count(), 4);
      assert.equal(await page.getByRole('link', { name:/Explore/ }).count(), 4);
    });
    await test('expertise cards pair artwork with content panels', async () => {
      await visit('expertise');
      const card = page.locator('.expertise-item').first();
      assert.equal(await page.locator('.expertise-item-content').count(), 4);
      assert.equal(await page.locator('.expertise-media').count(), 4);
      assert.equal(await card.locator('h3').textContent(), 'Molecular modelling');
      assert.equal(await card.locator('p').textContent(), 'Structure, dynamics and mechanisms');
      const geometry = await card.evaluate(el => {
        const card = el.getBoundingClientRect();
        const media = el.querySelector('.expertise-media');
        const frame = el.querySelector('.expertise-media-frame').getBoundingClientRect();
        const image = media.getBoundingClientRect();
        const subtitle = el.querySelector('.expertise-item-copy p').getBoundingClientRect();
        const action = el.querySelector('.expertise-link');
        const actionBox = action.getBoundingClientRect();
        return {
          frameHeight: frame.height / card.height,
          frameWidth: frame.width / card.width,
          imageWidth: image.width / card.width,
          objectFit: getComputedStyle(media).objectFit,
          objectPosition: getComputedStyle(media).objectPosition,
          actionBelowSubtitle: actionBox.top >= subtitle.bottom,
          actionWidth: actionBox.width,
          actionHeight: actionBox.height,
          actionRadius: parseFloat(getComputedStyle(action).borderRadius)
        };
      });
      assert.ok(geometry.frameHeight > .98, JSON.stringify(geometry));
      assert.ok(geometry.frameWidth > .6, JSON.stringify(geometry));
      assert.ok(geometry.imageWidth > .6, JSON.stringify(geometry));
      assert.equal(geometry.objectFit, 'contain', JSON.stringify(geometry));
      assert.equal(geometry.objectPosition, '50% 50%', JSON.stringify(geometry));
      assert.ok(geometry.actionBelowSubtitle, JSON.stringify(geometry));
      assert.ok(Math.abs(geometry.actionWidth - geometry.actionHeight) <= 1, JSON.stringify(geometry));
      assert.equal(geometry.actionRadius, 0, JSON.stringify(geometry));
    });
    await test('expertise artwork keeps full saturation on desktop and mobile', async () => {
      await visit('expertise', 0);
      const artwork = page.locator('.expertise-media').first();
      assert.equal(await artwork.evaluate(el => getComputedStyle(el).filter), 'none', 'desktop');
      await page.setViewportSize({ width:768, height:900 });
      await visit('expertise', 0);
      assert.equal(await artwork.evaluate(el => getComputedStyle(el).filter), 'none', 'mobile');
    });
    await test('section content follows title while scrolling upward', async () => {
      await scroll(page, 0);
      const top = await sectionTop('innovation');
      await scroll(page, top + 200);
      await scroll(page, top - 250);
      const state = await page.locator('#innovation').evaluate(section => {
        const title = section.querySelector('.section-title-wrapper');
        const content = section.querySelector('.section-reveal-content');
        return {
          classes: section.className,
          title: Number(getComputedStyle(title).opacity),
          content: Number(getComputedStyle(content).opacity)
        };
      });
      assert.ok(state.classes.includes('is-content-scroll-linked'));
      assert.ok(Math.abs(state.title - state.content) < 0.05, JSON.stringify(state));
    });
    await test('innovation content centers vertically', async () => {
      await visit('innovation');
      const centers = await page.locator('#innovation .section-content').evaluate(shell => {
        const intro = shell.querySelector('.innovation-intro').getBoundingClientRect();
        const body = shell.querySelector('.section-body').getBoundingClientRect();
        const shellRect = shell.getBoundingClientRect();
        return {
          content: (intro.top + body.bottom) / 2,
          shell: (shellRect.top + shellRect.bottom) / 2
        };
      });
      assert.ok(Math.abs(centers.content - centers.shell) < 1, JSON.stringify(centers));
    });
    await test('contact overlay opens and closes accessibly', async () => {
      await visit('footer');
      const trigger = page.locator('.footer-contact-button');
      await trigger.click();
      await page.waitForTimeout(100);
      const overlay = page.locator('[data-contact-overlay]');
      assert.ok(await overlay.isVisible());
      assert.equal(await page.locator('#contact-dialog-title').textContent(), 'Contact Us');
      assert.equal(await page.locator('.contact-close').evaluate(el => document.activeElement === el), true);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
      assert.equal(await overlay.isVisible(), false);
    });
    await test('baseline footer reveal and contact hit targets', async () => {
      await visit('footer');
      assert.ok(await page.locator('.footer').evaluate(el => getComputedStyle(el).clipPath.startsWith('inset(0px')));
      assert.ok(await page.locator('.footer-contact-button').evaluate(el => { const r=el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)); }));
    });

    if (stage !== 'baseline') {
      await test('scroll partial reversals preserve timed reveals', async () => {
        await scroll(page, 0);
        const top = await sectionTop('expertise');
        await scroll(page, top - 150);
        const before = await opacity('#expertise .section-body');
        await scroll(page, top - 170);
        const after = await opacity('#expertise .section-body');
        assert.ok(after < before + .3, `opacity jumped ${before} -> ${after}`);
      });
      await test('scroll complete upward exit rearms downward reveal', async () => {
        await visit('expertise');
        await visit('research');
        await visit('expertise');
        await scroll(page, 0);
        const top = await sectionTop('expertise');
        await scroll(page, top - 150);
        assert.ok(await opacity('#expertise .section-body') < .6);
        await page.waitForTimeout(1900);
        assert.ok(await opacity('#expertise .section-body') > .99);
      });
      await test('scroll repeated navigation restarts reveal', async () => {
        await visit('expertise');
        await page.locator('[data-chapter="expertise"]').click();
        await page.waitForTimeout(80);
        assert.ok(await opacity('#expertise .section-body') < .3);
        await page.waitForTimeout(2100);
        assert.ok(await opacity('#expertise .section-body') > .99);
      });
      await test('scroll long navigation remains active until arrival', async () => {
        await scroll(page, 0);
        await page.locator('[data-chapter="expertise"]').click();
        await page.waitForTimeout(2300);
        assert.ok(await page.evaluate(() => document.documentElement.classList.contains('is-navigation-scrolling')));
        await page.waitForTimeout(700);
        assert.ok(!await page.evaluate(() => document.documentElement.classList.contains('is-navigation-scrolling')));
      });
      await test('scroll reduced motion leaves every section readable', async () => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const id of ['expertise','research','innovation','projects']) {
          await visit(id, 100);
          assert.ok(await opacity('#' + id + ' .section-body') > .99, id);
        }
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      });
      await test('scroll user interruption releases navigation state', async () => {
        await scroll(page, 0);
        await page.locator('[data-chapter="expertise"]').click();
        await page.waitForTimeout(150);
        await page.mouse.wheel(0, 600); await page.waitForTimeout(100);
        assert.ok(!await page.evaluate(() => document.documentElement.classList.contains('is-navigation-scrolling')));
      });
      await test('scroll superseded navigation respects upward entry', async () => {
        await scroll(page, 0);
        await page.locator('[data-chapter="innovation"]').click();
        await page.waitForTimeout(50);
        await page.locator('[data-chapter="projects"]').click();
        await page.waitForTimeout(2400);
        await scroll(page, await sectionTop('innovation'));
        assert.ok(await opacity('#innovation .section-body') > .99);
        assert.equal(await page.locator('#innovation .innovation-main').first().evaluate(el => el.getAnimations().length), 0);
      });
      await test('scroll direct hash and browser history retain destinations', async () => {
        await page.goto(site.url + '/#innovation', { waitUntil: 'networkidle' });
        await page.waitForTimeout(200);
        assert.equal(new URL(page.url()).hash, '#innovation');
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - await sectionTop('innovation')) < 3);
        await page.locator('[data-chapter="projects"]').click(); await page.waitForTimeout(1200);
        await page.goBack(); await page.waitForTimeout(300);
        assert.equal(new URL(page.url()).hash, '#innovation');
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - await sectionTop('innovation')) < 3);
      });
      await test('scroll mobile innovation content is visible', async () => {
        await page.setViewportSize({ width:390, height:844 });
        await visit('innovation', 200);
        assert.ok(await opacity('.innovation-main') > .99);
        assert.equal(await page.locator('.innovation-main').first().evaluate(el => getComputedStyle(el).maskImage), 'none');
        await page.setViewportSize({ width:1440, height:900 });
      });
    }

    if (['responsive','all'].includes(stage)) {
      await test('responsive carousel survives mobile scroll and desktop return', async () => {
        await page.setViewportSize({ width:390,height:844 }); await visit('projects', 300);
        await page.locator('[data-projects-rail]').evaluate(el => el.scrollLeft = 900);
        await page.waitForTimeout(200);
        await page.setViewportSize({ width:1440,height:900 }); await visit('projects');
        assert.ok(await page.locator('[data-projects-rail]').evaluate(el => el.scrollLeft === 0));
        const rail = await bounds('[data-projects-rail]');
        const active = await bounds('.projects-slide[aria-hidden="false"]');
        assert.ok(Math.abs(rail.x - active.x) < 2);
        assert.ok(await page.locator('.p-img').first().evaluate(el => !el.style.transform));
      });
      await test('responsive mobile carousel keyboard advances visible slides', async () => {
        await page.setViewportSize({ width:390,height:844 }); await visit('projects', 300);
        await page.locator('[data-projects-rail]').evaluate(el => el.scrollLeft = 0);
        await page.locator('[data-projects-rail]').focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(600);
        assert.ok(await page.locator('[data-projects-rail]').evaluate(el => el.scrollLeft > 150));
      });
      for (const [width,height] of [[1920,1080],[1440,900],[1366,768],[1024,600],[981,768],[980,768],[768,1024],[680,800],[390,844],[320,568],[844,390]]) {
        await test(`responsive geometry ${width}x${height}`, async () => {
          await page.setViewportSize({ width,height });
          await scroll(page, 0); await page.waitForTimeout(350);
          assert.ok(await page.locator('.hero-title').evaluate(el => { const range=document.createRange(); range.selectNodeContents(el); return [...range.getClientRects()].every(rect => rect.left >= 0 && rect.right <= innerWidth + 1); }), 'hero text clipped');
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'page overflow');
          await visit('innovation', 2000);
          assert.ok(await opacity('.innovation-main') > .99);
          await page.screenshot({ path:path.join(output, `${width}-${height}-innovation.png`) });
          await visit('footer', 200);
          const intro = await bounds('.footer-contact-button'), meta = await bounds('.footer-meta'), cta = await bounds('.footer-cta');
          assert.ok(intro.y + intro.height <= meta.y + 1, 'footer intro overlaps metadata');
          assert.ok(meta.y + meta.height <= cta.y + 1, 'footer metadata overlaps wordmark');
          assert.ok(cta.x >= 0 && cta.x + cta.width <= width + 1, 'wordmark overflow');
          await page.screenshot({ path:path.join(output, `${width}-${height}-footer.png`) });
        });
      }
    }
    await test('runtime console remains clean', async () => { assert.deepEqual(site.errors, []); });
  } finally {
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({ stage, root, results, errors:site.errors, failedRequests:site.failedRequests }, null, 2));
    await site.close();
  }
  const failures = results.filter(result => !result.pass);
  console.log(`${results.length - failures.length}/${results.length} passed`);
  if (failures.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
