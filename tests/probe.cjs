const { start, scroll } = require('./browser.cjs');
(async () => {
  const site = await start(); const {page}=site;
  try {
    await page.goto(site.url,{waitUntil:'networkidle'});
    for (const id of ['expertise','research','expertise','home','expertise']) {
      const top=await page.locator('#'+id).evaluate(el=>el.getBoundingClientRect().top+scrollY);
      await scroll(page,top-(id==='expertise'?150:0));
      console.log(id,await page.evaluate(()=>({y:scrollY,previousScrollPosition,scrollDirection,records:[...sectionRevealRecords].map(([el,r])=>({id:el.id,was:r.wasIntersecting,classes:el.className,opacity:getComputedStyle(r.content).opacity,animations:r.content.getAnimations().map(a=>({time:a.currentTime,start:a.startTime}))}))})));
      await page.waitForTimeout(1900);
    }
  } finally { await site.close(); }
})();
