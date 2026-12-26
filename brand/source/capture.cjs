// Captures the local RIVA guest preview, with no authenticated account data.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const out = path.resolve(__dirname, '../source/captures');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const findings = [];
  page.on('pageerror', error => findings.push(String(error)));
  for (const route of ['home', 'cash', 'income', 'expenses', 'accounts', 'reports', 'assistant']) {
    await page.goto(`${process.env.RIVA_PREVIEW || 'http://127.0.0.1:3101'}/${route}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(1700);
    await page.screenshot({path: path.join(out, `${route}.png`)});
    console.log(route, await page.title(), (await page.locator('body').innerText()).slice(0, 180).replace(/\n/g, ' '));
  }
  await browser.close();
  console.log('Page errors', findings);
})().catch(error => { console.error(error); process.exitCode = 1; });
