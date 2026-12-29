const assert = require("node:assert/strict");

module.exports = async function navigation(browser, token, root, output) {
  const page = await browser.newPage({viewport:{width:490,height:720}});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {
    if (m.type()==="error" && !m.text().includes("503")) errors.push(m.text().slice(0,120));
  });
  await page.addInitScript(token => {
    localStorage.setItem("ledgerai.access_token", token);
    localStorage.setItem("ledgerai.theme","dark");
  },token);
  const tabs = page.locator(".riva-tabbar");
  const more = tabs.locator("button");
  const dialog = page.locator(".riva-more[open]");
  const panel = page.locator(".advisor-live");
  const top = page.locator("header.fixed:visible").first();
  const go = async route => {
    await tabs.locator('[href="/'+route+'"]').click();
    await page.waitForURL(root+route);
    await tabs.locator('[href="/'+route+'"][aria-current=page]').waitFor();
  };
  await page.goto(root+"home");
  await tabs.waitFor();
  await page.locator("main .riva-value").first().waitFor();
  await page.evaluate(() => {
    window.failures = new Set();
    const nav = document.querySelector(".riva-tabbar");
    function check() {
      if (innerWidth < 768 && !document.querySelector("dialog[open]")) {
        if (!nav.isConnected || nav.querySelectorAll(".lg-tab").length !== 5) failures.add("unmounted");
        for (const el of nav.querySelectorAll(".lg-tab .lg-tab-label,.lg-tab .lg-tab-icon")) {
          const s = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          if (!box.width || box.left < 0 || box.right > innerWidth || s.visibility==="hidden" || s.color.endsWith(", 0)")) failures.add("hidden tab");
        }
        for(const el of document.querySelectorAll("main .riva-value")) {
          for(let n=el;n;n=n.parentElement) if (+getComputedStyle(n).opacity<.95) failures.add(location.pathname+" dim "+n.tagName+" "+n.className+" "+getComputedStyle(n).animationName);
        }
      }
      requestAnimationFrame(check);
    }
    check();
  });
  await page.screenshot({path:output+"/nav-home.png"});
  for(const y of [900,1500,0]) {
    await page.locator("main").first().evaluate((el,y)=>el.scrollTo(0,y), y);
    await page.waitForTimeout(100);
  }
  for(let i=0;i<2;i++) {
    await go("cash"); await go("assistant"); await go("reports"); await go("home");
  }
  for(let i=0;i<5;i++) {await go("cash");await go("home");}
  console.log("Repeated tabs OK");
  await go("assistant");
  await top.locator("button[aria-expanded]").first().click();
  await page.locator("main aside:visible").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("main aside:visible").waitFor({state:"hidden"});
  await go("cash");
  await top.locator('a[href="/home"]').click();
  await page.waitForURL(root+"home");
  for(let i=0;i<2;i++) await top.locator("[aria-label*='mode']").click();
  const switcher = top.locator('[aria-label="Switch business"]');
  await switcher.click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  assert.equal(await switcher.getAttribute("aria-expanded"),"false");
  await switcher.click();
  await page.mouse.click(10,310);
  assert.equal(await switcher.getAttribute("aria-expanded"),"false");
  const profile = top.locator('button[aria-label="Profile menu"]');
  await profile.click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(450);
  assert.equal(await profile.getAttribute("aria-expanded"),"false");
  console.log("Top controls OK");
  await tabs.locator("a").first().focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({path:output+"/nav-more.png"});
  const links = await dialog.locator("a").evaluateAll(els=>els.map(e=>e.pathname));
  assert.equal(new Set(links).size,16);
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"detached"});
  for(let i=0;i<3;i++) {
    await more.click();
    await dialog.locator("header button").click();
  }
  for(const width of [320,375,600,767]) {
    await page.setViewportSize({width,height:720});
    await more.click();
    await dialog.waitFor();
    assert(await dialog.evaluate(el=>el.scrollWidth===el.clientWidth));
    await page.setViewportSize({width:900,height:720});
    await dialog.waitFor({state:"detached"});
  }
  await page.setViewportSize({width:490,height:720});
  for(const path of links) {
    await more.click();
    await dialog.locator('a[href="'+path+'"]').click();
    await page.waitForURL(root+path.slice(1));
    await dialog.waitFor({state:"detached"});
    if (path==="/advisor") await panel.waitFor();
  }
  console.log("More routes OK",links.length);
  assert.deepEqual(await page.evaluate(()=>[...failures]),[]);
  await page.goto(root+"advisor");
  await panel.waitFor();
  await go("home");
  const endpoint = "**/api/businesses/*/advisor";
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route(endpoint,async route => {
    await gate;
    assert(route.request().failure(), "Leaving Advisor must cancel the pending read");
  });
  const slow = page.waitForRequest(endpoint);
  await page.locator('main a[href="/advisor"]').first().click();
  await slow;
  const cancelled = page.waitForEvent("requestfailed", req=>req.url().endsWith("/advisor"));
  await go("reports");
  await cancelled;
  release();
  await page.unroute(endpoint);
  await go("home");
  await page.route(endpoint,r=>r.fulfill({status:503,json:{detail:"unavailable"}}));
  await page.locator('main a[href="/advisor"]').first().click();
  const retry = page.getByText("Try again").first();
  await retry.waitFor();
  await page.unroute(endpoint);
  await retry.click();
  await panel.waitFor();
  await go("cash");
  await switcher.click();
  await top.getByText("Second QA",{exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector("header.fixed [aria-expanded=true]"));
  await switcher.click();
  await top.getByText("QA workspace",{exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector("header.fixed [aria-expanded=true]"));
  await profile.click();
  await page.getByText("Edit Profile",{exact:true}).filter({visible:true}).first().click();
  await page.waitForURL(root+"settings");
  await profile.click();
  await page.getByText("Log Out",{exact:true}).filter({visible:true}).first().click();
  await top.getByText(/sign in/i).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Advisor, failure recovery and visibility OK");
  await page.close();
};
