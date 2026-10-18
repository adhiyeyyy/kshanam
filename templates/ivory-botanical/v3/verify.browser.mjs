// Read-only DEV journey checks. Supply an existing Playwright module; no app dependency is added.
const {chromium, webkit} = await import(process.env.KSHANAM_PLAYWRIGHT_MODULE || 'playwright');
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('work/v3-browser',{recursive:true});
const browser=process.env.KSHANAM_VERIFY_ENGINE === 'webkit' ? await webkit.launch({headless:true}) : await chromium.launch({headless:true,channel:'chrome'});
const results=[];
try {
const url=process.env.KSHANAM_VERIFY_LIVE || 'http://127.0.0.1:3101/invite/dev-test-ivory-v3-20261005';
const preview=process.env.KSHANAM_VERIFY_PREVIEW || 'http://127.0.0.1:3102/admin/invitations/9e745315-2292-4b59-ae1a-d5cd5b9fd518/preview?canvas=1';
for (const {width,url:journey,surface} of [390,768,1440].flatMap(width=>[{width,url,surface:'live'},{width,url:preview,surface:'preview'}])) {
 console.log(`Checking ${surface} at ${width}px`);
 const context=await browser.newContext({viewport:{width,height:844}});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 assert.equal((await page.goto(journey)).status(),200);
 await page.waitForSelector('.story-opening[data-enhanced="true"]');
 assert.equal(await page.locator('h1').count(),1);
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
 assert.equal(await page.locator('audio').getAttribute('preload'),'none');
 assert.equal(await page.locator('.story-audio small').count(),0);
 assert.equal(await page.locator('.story-audio').innerText(),'♪');
 const control=await page.locator('.story-audio button').boundingBox();assert.equal(control.width,44);assert.equal(control.height,44);
 assert.ok(!(await page.content()).includes('DEV audio sample'));
 await page.screenshot({path:`work/v3-browser/opening-${surface}-${width}.png`});
 await page.evaluate(() => {
   window.openingCheck={calls:[],start:0,finished:0};
   const audio=document.querySelector('audio');const original=audio.play.bind(audio);
   audio.play=()=>{window.openingCheck.calls.push({time:performance.now(),active:navigator.userActivation?.isActive,phase:document.querySelector('.story-opening').dataset.opening});return original();};
   document.querySelector('.story-seal-button').addEventListener('click',event=>{window.openingCheck.start=performance.now();window.openingCheck.trusted=event.isTrusted;},{capture:true});
   document.addEventListener('click',()=>{window.openingCheck.synchronousCalls=window.openingCheck.calls.length;},{once:true});
   new MutationObserver(()=>{if(document.querySelector('.story-opening').dataset.opening==='open')window.openingCheck.finished=performance.now();}).observe(document.querySelector('.story-opening'),{attributes:true,attributeFilter:['data-opening']});
 });
 await page.getByRole('button',{name:'Open invitation',exact:true}).click();
 await page.waitForTimeout(900);
 await page.screenshot({path:`work/v3-browser/doors-moving-${surface}-${width}.png`});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.waitForSelector('.story-opening[data-opening="open"]');
 const opening=await page.evaluate(()=>window.openingCheck);
 assert.equal(opening.trusted,true);assert.equal(opening.synchronousCalls,1);assert.equal(opening.calls.length,1);
 assert.equal(opening.calls[0].active,true);assert.equal(opening.calls[0].phase,'closed');
 assert.ok(opening.calls[0].time-opening.start<50);
 assert.ok(opening.finished-opening.start>=3200 && opening.finished-opening.start<4000);
 assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
 assert.equal(await page.locator('.story-doorway').count(),0);
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),false);
 await page.screenshot({path:`work/v3-browser/opened-${surface}-${width}.png`});
 await page.getByRole('button',{name:/^Pause/}).click();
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
 const audio=page.locator('audio');await audio.evaluate(a=>{a.muted=true});await page.getByRole('button',{name:/Play music|Retry music/}).focus();await page.keyboard.press('Enter');await page.waitForTimeout(800);assert.equal(await audio.evaluate(a=>a.paused),false);
 const before=await audio.evaluate(a=>a.currentTime);await page.locator('#v3-closing').scrollIntoViewIfNeeded();await page.waitForFunction(before=>document.querySelector('audio').currentTime>before,before,{timeout:15000});assert.ok(await audio.evaluate(a=>a.currentTime)>before);const pause=page.getByRole('button',{name:/^Pause/});assert.equal(await pause.getAttribute('aria-pressed'),'true');await pause.press('Space');assert.equal(await audio.evaluate(a=>a.paused),true);
 assert.equal(await page.locator('#v3-rsvp button').isDisabled(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`document overflow ${width}`);
 await page.screenshot({path:`work/v3-browser/closing-${surface}-${width}.png`});
 await page.screenshot({path:`work/v3-browser/full-${surface}-${width}.png`,fullPage:true});
 results.push({surface,width,opening,chapters,images:await page.locator('img').count(),dom:await page.locator('*').count(),errors});assert.deepEqual(errors,[]);
 await context.close();
}
const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const rp=await reduced.newPage();await rp.goto(url);await rp.getByRole('button',{name:'Open invitation',exact:true}).press('Enter');await rp.waitForSelector('.story-opening[data-opening="open"]');assert.equal(await rp.locator('audio').evaluate(a=>a.paused),false);await rp.locator('.story-date-reveal').scrollIntoViewIfNeeded();
assert.equal(await rp.locator('.story-date-cover').evaluate(e=>getComputedStyle(e).display),'none');
assert.equal(await rp.locator('h1 > span').first().evaluate(e=>getComputedStyle(e).animationName),'none');
await rp.screenshot({path:'work/v3-browser/reduced-motion.png'});await reduced.close();
const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const np=await nojs.newPage();await np.goto(url);await np.getByRole('link',{name:'Skip opening'}).click();assert.equal(await np.locator('audio').isVisible(),true);assert.equal(await np.locator('.story-audio button').isVisible(),false);assert.equal(await np.locator('.story-date-cover').evaluate(e=>getComputedStyle(e).display),'none');await nojs.close();
const gesture=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await gesture.goto(url);await gesture.getByRole('button',{name:'Skip opening'}).click();await gesture.locator('.story-date-cover').scrollIntoViewIfNeeded();const box=await gesture.locator('.story-date-cover').boundingBox();await gesture.mouse.move(box.x+20,box.y+20);await gesture.mouse.down();await gesture.mouse.move(box.x+90,box.y+20,{steps:5});await gesture.mouse.up();assert.equal(await gesture.locator('.story-date-reveal').getAttribute('data-revealed'),'true');await gesture.reload();await gesture.getByRole('button',{name:'Skip opening'}).click();await gesture.locator('.story-date-cover').tap();assert.equal(await gesture.locator('.story-date-reveal').getAttribute('data-revealed'),'true');await gesture.close();
// Focused opening branches: Skip, rejected playback, keyboard, navigation and fallback cleanup.
const openingBranches=[];
for (const width of [390,768,1440]) {
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:width===390});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(url);await page.waitForSelector('.story-opening[data-enhanced="true"]');
 await page.getByRole('button',{name:'Skip opening'}).click();
 assert.equal(await page.locator('.story-opening').getAttribute('data-opening'),'open');
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
 assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
 await page.locator('#v3-program').scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>scrollY)>0);
 await page.reload();await page.waitForSelector('.story-opening[data-enhanced="true"]');
 await page.evaluate(()=>{
   const audio=document.querySelector('audio');window.branchCheck={calls:0,fail:true};const play=audio.play.bind(audio);
   audio.play=()=>{window.branchCheck.calls++;if(window.branchCheck.fail)return Promise.reject(new DOMException('Test rejection','NotAllowedError'));return play();};
 });
 const open=page.getByRole('button',{name:'Open invitation',exact:true});await open.focus();await page.keyboard.press('Space');
 // Duplicate programmatic activations cannot request playback again.
 await page.locator('.story-seal-button').evaluate(e=>{e.click();e.click();});
 await page.getByRole('status').filter({hasText:'Song could not start'}).waitFor();
 assert.equal(await page.evaluate(()=>window.branchCheck.calls),1);
 await page.waitForSelector('.story-opening[data-opening="open"]');
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
 assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),'');
 await page.evaluate(()=>{window.branchCheck.fail=false;});
 await page.getByRole('button',{name:/Play music|Retry music/}).press('Enter');
 await page.waitForFunction(()=>!document.querySelector('audio').paused);
 assert.equal(await page.evaluate(()=>window.branchCheck.calls),2);
 assert.equal(await page.locator('.story-audio [role="status"]').count(),0);
 const position=await page.locator('audio').evaluate(a=>a.currentTime);
 await page.locator('#v3-closing').scrollIntoViewIfNeeded();await page.waitForFunction(position=>document.querySelector('audio').currentTime>position,position,{timeout:15000});
 assert.ok(await page.locator('audio').evaluate(a=>a.currentTime)>position);
 await page.reload();await page.waitForSelector('.story-opening[data-enhanced="true"]');
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
 if(width===390)await page.getByRole('button',{name:'Open invitation',exact:true}).tap();else await page.getByRole('button',{name:'Open invitation',exact:true}).press('Enter');
 await page.waitForFunction(()=>!document.querySelector('audio').paused);
 await page.getByRole('button',{name:'Skip opening'}).click();
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),false);
 assert.equal(await page.locator('.story-doorway').count(),0);
 await page.waitForTimeout(4000);assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
 await page.goto('http://127.0.0.1:3101/templates');assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
 await page.goBack();await page.waitForSelector('.story-opening[data-enhanced="true"]');
 assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
 await page.goto('http://127.0.0.1:3101/templates');assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),'');
 await page.goto(url);await page.waitForSelector('.story-opening[data-enhanced="true"]');
 // Lost animation-end events still release the guest within four seconds.
 await page.locator('.story-doorway').evaluate(e=>e.addEventListener('animationend',event=>event.stopPropagation()));
 await page.getByRole('button',{name:'Open invitation',exact:true}).click();await page.waitForSelector('.story-opening[data-opening="open"]');
 assert.equal(await page.evaluate(()=>document.body.style.overflow),'');assert.deepEqual(errors,[]);
 openingBranches.push({width,skip:true,failureRetry:true,repeatGuard:true,keyboard:true,navigation:true,fallback:true,errors});await context.close();
}
for (const width of [390,768,1440]) for (const mode of ['reduced','no-js']) {
 const context=await browser.newContext({viewport:{width,height:844},...(mode==='reduced'?{reducedMotion:'reduce'}:{javaScriptEnabled:false})});const page=await context.newPage();await page.goto(url);
 if(mode==='reduced') {
   await page.waitForSelector('.story-opening[data-enhanced="true"]');
   await page.getByRole('button',{name:'Open invitation',exact:true}).press('Enter');
   await page.waitForSelector('.story-opening[data-opening="open"]');
   assert.equal(await page.locator('audio').evaluate(a=>a.paused),false);
 }else {
   assert.equal(await page.locator('.story-doorway').isVisible(),false);await page.getByRole('link',{name:'Skip opening'}).click();
   assert.equal(await page.locator('audio').isVisible(),true);
 }
 assert.equal(await page.locator('.story-date-cover').evaluate(e=>getComputedStyle(e).display),'none');
 assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
 for(const chapter of await page.locator('[data-chapter]').all()){await chapter.scrollIntoViewIfNeeded();assert.equal(await chapter.evaluate(e=>e.scrollWidth<=e.clientWidth),true);}
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await context.close();
}
await writeFile('work/v3-browser/results.json',JSON.stringify({results,openingBranches,reducedMotion:true,noJavaScript:true,drag:true,tap:true,keyboardAudio:true},null,2));console.log(JSON.stringify({results,openingBranches,reducedMotion:true,noJavaScript:true,drag:true,tap:true,keyboardAudio:true}));
} finally { await browser.close(); }
