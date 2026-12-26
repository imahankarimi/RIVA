// Isolated browser fixture. Intercept every API call; only the identity response
// is staged. Existing frontend offline demo data supplies the displayed records.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await page.addInitScript(() => { localStorage.setItem('ledgerai.access_token', 'riva-local-film-fixture'); });
  const business = {id:'film-fixture',name:'RIVA Studio Sample',base_currency:'USD',language:'en'};
  await page.route('**/api/**', route => route.request().url().endsWith('/api/auth/me') ? route.fulfill({ json:{id:'film-fixture',email:'studio@example.invalid',first_name:'RIVA',last_name:'Studio',is_verified:true,business,businesses:[{...business,is_current:true}]}, headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'} }) : route.abort());
  page.on('pageerror', e => console.error(e.message));
  for (const route of ['overview','transactions','accounts','income','expenses','reports','assistant','advisor']) {
    await page.goto(`${process.env.RIVA_DESKTOP || 'http://127.0.0.1:3100'}/${route}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(1400);
    await page.screenshot({path: path.join(__dirname, 'captures', `desktop-${route}.png`)});
    console.log(route, (await page.locator('body').innerText()).slice(0, 130).replace(/\n/g,' '));
  }
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
