// Read-only DEV journey checks. Supply an existing Playwright module; no app dependency is added.
const {chromium} = await import(process.env.KSHANAM_PLAYWRIGHT_MODULE || 'playwright');
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('work/v3-browser',{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});
const results=[];
try {
const url=process.env.KSHANAM_VERIFY_LIVE || 'http://127.0.0.1:3101/invite/dev-test-ivory-v3-20261005';
const preview=process.env.KSHANAM_VERIFY_PREVIEW || 'http://127.0.0.1:3102/admin/invitations/9e745315-2292-4b59-ae1a-d5cd5b9fd518/preview?canvas=1';
for (const {width,url:journey,surface} of [390,768,1440].flatMap(width=>[{width,url,surface:'live'},{width,url:preview,surface:'preview'}])) {
 const context=await browser.newContext({viewport:{width,height:844}});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 assert.equal((await page.goto(journey)).status(),200);
 await page.waitForTimeout(4700);
 assert.equal(await page.locator('h1').count(),1);
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
 assert.equal(await page.locator('audio').getAttribute('preload'),'none');
 await page.screenshot({path:`work/v3-browser/opening-${surface}-${width}.png`});
 await page.getByRole('link',{name:'Open invitation'}).click();
 await page.waitForFunction(()=>document.activeElement?.id==='v3-invitation-heading');
 await page.getByRole('button',{name:'Reveal the date'}).focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('.story-date-reveal').getAttribute('data-revealed'),'true');
 await page.waitForTimeout(1100);
 const chapters=await page.locator('[data-chapter]').count();
 for(let i=0;i<chapters;i++) {
   const chapter=page.locator('[data-chapter]').nth(i);await chapter.evaluate(e=>e.scrollIntoView({block:'start'}));await page.waitForTimeout(1250);
   await chapter.screenshot({path:`work/v3-browser/${surface}-${await chapter.getAttribute('id')}-${width}.png`});
   assert.equal(await chapter.evaluate(e=>e.scrollWidth<=e.clientWidth),true,`chapter ${i} overflow ${width}`);
 }
 await page.locator('.story-gallery').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>[...document.querySelectorAll('.story-main img')].every(i=>i.complete&&i.naturalWidth>0));
 const entries=await page.locator('#v3-program li h3').allTextContents();assert.deepEqual(entries,['Welcome & morning tea','Wedding ceremony','Lunch in the courtyard']);
 const seconds=await page.locator('.ivory-countdown dd').last().textContent();await page.waitForTimeout(1200);assert.notEqual(await page.locator('.ivory-countdown dd').last().textContent(),seconds);
 const target=Date.parse('2030-11-10T10:00:00+05:30');const days=Math.floor((target-Date.now())/86400000);assert.equal(Number(await page.locator('.ivory-countdown dd').first().textContent()),days);
 const map=page.getByRole('link',{name:/Find the courtyard for/});assert.equal(await map.getAttribute('href'),'https://www.google.com/maps?q=Fort+Kochi');
 const audio=page.locator('audio');await audio.evaluate(a=>{a.muted=true});await page.getByRole('button',{name:/Play our song/}).focus();await page.keyboard.press('Enter');await page.waitForTimeout(800);assert.equal(await audio.evaluate(a=>a.paused),false);
 const before=await audio.evaluate(a=>a.currentTime);await page.locator('#v3-closing').scrollIntoViewIfNeeded();await page.waitForTimeout(500);assert.ok(await audio.evaluate(a=>a.currentTime)>before);const pause=page.getByRole('button',{name:/Pause our song/});assert.equal(await pause.getAttribute('aria-pressed'),'true');await pause.press('Space');assert.equal(await audio.evaluate(a=>a.paused),true);
 assert.equal(await page.locator('#v3-rsvp button').isDisabled(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`document overflow ${width}`);
 await page.screenshot({path:`work/v3-browser/closing-${surface}-${width}.png`});
 await page.screenshot({path:`work/v3-browser/full-${surface}-${width}.png`,fullPage:true});
 results.push({surface,width,chapters,images:await page.locator('img').count(),dom:await page.locator('*').count(),errors});assert.deepEqual(errors,[]);
 await context.close();
}
const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const rp=await reduced.newPage();await rp.goto(url);await rp.locator('.story-date-reveal').scrollIntoViewIfNeeded();
assert.equal(await rp.locator('.story-date-cover').evaluate(e=>getComputedStyle(e).display),'none');
assert.equal(await rp.locator('h1 > span').first().evaluate(e=>getComputedStyle(e).animationName),'none');
await rp.screenshot({path:'work/v3-browser/reduced-motion.png'});await reduced.close();
const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const np=await nojs.newPage();await np.goto(url);await np.getByRole('link',{name:'Skip opening'}).click();assert.equal(await np.locator('audio').isVisible(),true);assert.equal(await np.locator('.story-audio button').isVisible(),false);assert.equal(await np.locator('.story-date-cover').evaluate(e=>getComputedStyle(e).display),'none');await nojs.close();
const gesture=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await gesture.goto(url);await gesture.locator('.story-date-cover').scrollIntoViewIfNeeded();const box=await gesture.locator('.story-date-cover').boundingBox();await gesture.mouse.move(box.x+20,box.y+20);await gesture.mouse.down();await gesture.mouse.move(box.x+90,box.y+20,{steps:5});await gesture.mouse.up();assert.equal(await gesture.locator('.story-date-reveal').getAttribute('data-revealed'),'true');await gesture.reload();await gesture.locator('.story-date-cover').tap();assert.equal(await gesture.locator('.story-date-reveal').getAttribute('data-revealed'),'true');await gesture.close();
await writeFile('work/v3-browser/results.json',JSON.stringify({results,reducedMotion:true,noJavaScript:true,drag:true,tap:true,keyboardAudio:true},null,2));console.log(JSON.stringify({results,reducedMotion:true,noJavaScript:true,drag:true,tap:true,keyboardAudio:true}));
} finally { await browser.close(); }
