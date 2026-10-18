import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
await mkdir('work/v3-browser', {recursive:true});
const { chromium } = await import(process.env.KSHANAM_PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
try {
 for(const width of [390,768,1440]) {
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.goto('http://127.0.0.1:3102/templates/ivory-botanical');
  await page.waitForSelector('.story-opening[data-enhanced="true"]');
  assert.equal(await page.locator('.site-header,.site-footer,.demo-toolbar,.story-sprig').count(),0);
  assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
  await page.screenshot({path:`work/v3-browser/refined-doors-${width}.png`});
  await page.getByRole('button',{name:'Open invitation',exact:true}).click();
  await page.waitForSelector('.story-opening[data-opening="open"]');
  assert.equal(await page.locator('.story-opening').evaluate(e=>Math.round(e.getBoundingClientRect().top)),0);
  assert.equal(await page.evaluate(()=>scrollY),0);
  await page.waitForFunction(()=>!document.querySelector('audio').paused);
  await page.screenshot({path:`work/v3-browser/refined-opened-${width}.png`});
  await page.locator('#v3-date').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({path:`work/v3-browser/refined-date-${width}.png`});
  const before=await page.locator('audio').evaluate(a=>a.currentTime);
  await page.locator('#v3-closing').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
  assert.ok(await page.locator('audio').evaluate(a=>a.currentTime)>before);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.close();
 }
 for(const mode of ['reduced','no-js','retry','skip','fallback']) {
  const context=await browser.newContext({viewport:{width:390,height:844},...(mode==='reduced'?{reducedMotion:'reduce'}:mode==='no-js'?{javaScriptEnabled:false}:{})});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:3101/templates/ivory-botanical');
  if(mode==='no-js') {
   assert.equal(await page.locator('.story-doorway').isVisible(),false);
   assert.equal(await page.locator('.story-date-cover').isVisible(),false);
   assert.equal(await page.locator('audio').isVisible(),true);
  } else {
   await page.waitForSelector('.story-opening[data-enhanced="true"]');
   if(mode==='retry') await page.locator('audio').evaluate(audio=>{const play=audio.play.bind(audio);let fail=true;audio.play=()=>{if(fail){fail=false;return Promise.reject(new DOMException('Test rejection','NotAllowedError'));}return play();};});
   if(mode==='fallback') await page.locator('.story-doorway').evaluate(e=>e.addEventListener('animationend',event=>event.stopPropagation()));
   await page.getByRole('button',{name:mode==='skip'?'Skip opening':'Open invitation',exact:true}).press('Enter');
   await page.waitForSelector('.story-opening[data-opening="open"]');
   assert.equal(await page.evaluate(()=>scrollY),0);
   assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
   if(mode==='skip') assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
   else {
    if(mode==='retry') await page.getByRole('button',{name:'Retry music'}).press('Enter');
    await page.waitForFunction(()=>!document.querySelector('audio').paused);
    await page.getByRole('button',{name:'Pause music'}).press('Space');
    assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
   }
  }
  await context.close();
 }
 const response=await fetch('http://127.0.0.1:3101/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3');
 const served=Buffer.from(await response.arrayBuffer());const local=await readFile('public/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3');
 assert.equal(createHash('sha256').update(served).digest('hex'),createHash('sha256').update(local).digest('hex'));
 console.log('PASS: fullscreen demo, top alignment, no leaves/chrome, gesture playback, persistent music; 390/768/1440; served MP3 matches reference; reduced motion, no-JS, retry, skip, keyboard pause, animation fallback.');
} finally {await browser.close();}
