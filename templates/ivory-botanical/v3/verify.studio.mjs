// Creates a fictional DEV invitation through the real studio, including publication.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.KSHANAM_PLAYWRIGHT_MODULE || 'playwright');
const admin = 'http://127.0.0.1:3102';
const publicSite = 'http://127.0.0.1:3101';
const slug = `dev-test-ivory-studio-v3-${Date.now()}`;
await mkdir('work/v3-browser', { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${admin}/admin/templates`);
  assert.equal(await page.getByRole('link', { name: 'Use this design', exact: true }).count(), 1);
  await page.screenshot({ path: 'work/v3-browser/studio-catalog.png', fullPage: true });
  await page.getByRole('link', { name: 'Use this design', exact: true }).click();
  assert.equal(await page.locator('#template').inputValue(), 'ivory-botanical@3');
  for (const version of [3]) {
    await page.locator('#template').selectOption(`ivory-botanical@${version}`);
    assert.equal(await page.locator('#editor-story').count(), version === 3 ? 1 : 0);
    assert.equal(await page.locator('#gallery-order').count(), version >= 2 ? 1 : 0);
    assert.equal(await page.getByRole('link', { name: 'Preview this design' }).getAttribute('href'), `/templates/ivory-botanical?version=${version}`);
  }
  const welcome = 'Join our fictional studio verification celebration.';
  for (const [field, value] of Object.entries({ person1: 'Asha', person2: 'Kiran', family1: 'Our families', family2: 'Our loved ones', eventTitle: 'Wedding ceremony', date: '2030-11-10', time: '10:00', venueName: 'Example Garden', address: 'Fictional garden for studio verification', mapUrl: 'https://www.google.com/maps', welcome, closing: 'We look forward to celebrating together.', slug })) {
    await page.locator(`#${field}`).fill(value);
  }
  await page.locator('#editor-story > fieldset').filter({ has: page.getByText('Date reveal', { exact: true }) }).getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.waitForURL(/\/admin\/invitations\/[a-f0-9-]+\?saved=1/).catch(async error => { console.log(await page.locator("[role=alert]").allTextContents()); throw error; });
  const editor = page.url().split('?')[0];
  const id = editor.split('/').at(-1);
  assert.equal(await page.locator('#template option').count(), 1);
  assert.equal(await page.locator('#template').inputValue(), 'ivory-botanical@3');
  const preview = `${editor}/preview`;
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } });
  assert.equal((await guest.goto(`${preview}?canvas=1`)).status(), 200);
  await guest.getByRole('button', { name: 'Open invitation', exact: true }).press('Enter');
  await guest.waitForSelector('.story-opening[data-opening="open"]');
  assert.equal(await guest.locator('.ivory-story').count(), 1);
  await guest.getByRole('button', { name: 'Reveal the date' }).click();
  assert.equal(await guest.locator('.story-date-reveal').getAttribute('data-revealed'), 'true');
  await page.getByRole('button', { name: 'Publish saved draft', exact: true }).click();
  await page.waitForURL(/\?published=1/);
  const live = `${publicSite}/invite/${slug}`;
  assert.equal((await guest.goto(live)).status(), 200);
  assert.equal(await guest.locator('.ivory-story').count(), 1);
  assert.ok((await guest.locator('body').textContent()).includes(welcome));
  await page.locator('#welcome').fill(`${welcome} Unpublished draft verification.`);
  assert.equal(await page.getByRole('button', { name: 'Publish saved draft', exact: true }).isDisabled(), true);
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.waitForURL(/\?saved=1/);
  await guest.goto(`${preview}?canvas=1`);
  assert.ok((await guest.locator('body').textContent()).includes('Unpublished draft verification.'));
  await guest.goto(live);
  assert.ok(!(await guest.locator('body').textContent()).includes('Unpublished draft verification.'));
  // Restore the fictional draft's original copy, leaving publication unchanged.
  await page.locator('#welcome').fill(welcome);
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.waitForURL(/\?saved=1/);
  for (const version of [3]) {
    assert.equal((await guest.goto(`${publicSite}/templates/ivory-botanical?version=${version}`)).status(), 200);
    assert.equal(await guest.locator('.ivory-story').count(), version === 3 ? 1 : 0);
    if (version === 3) {
      await guest.getByRole('button', { name: 'Skip opening' }).click();
      assert.equal(await guest.locator('#v3-date').count(), 1);
    }
    assert.equal(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal((await page.goto(`${admin}/admin/invitations/new?template=ivory-botanical@${version}`)).status(), 200);
    assert.equal(await page.locator('#template').inputValue(), `ivory-botanical@${version}`);
  }
  for (const version of [1, 2, 4]) {
    assert.equal((await page.goto(`${admin}/admin/invitations/new?template=ivory-botanical@${version}`)).status(), 404);
    assert.equal((await guest.goto(`${publicSite}/templates/ivory-botanical?version=${version}`)).status(), 404);
  }
  assert.equal((await guest.goto(`${publicSite}/templates/ivory-botanical`)).status(), 200);
  assert.equal(await guest.locator('.site-header, .demo-toolbar, .demo-disclaimer, .site-footer').count(), 0);
  assert.equal((await guest.goto(`${publicSite}/templates/ivory-botanical?version=4`)).status(), 404);
  assert.deepEqual(errors, []);
  const result = { id, slug, preview, live, template: 'ivory-botanical@3', catalogSelection: true, draftPreviewPublishLive: true, draftIsolation: true, exactDemoVersions: [3], errors };
  await writeFile('work/v3-browser/studio-results.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} finally { await browser.close(); }
