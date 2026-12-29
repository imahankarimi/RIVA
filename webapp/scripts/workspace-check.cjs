// Use only with a disposable loopback database. Creates a separate user and 45 initial entries per viewport.
// Run with PLAYWRIGHT_CORE pointing at an installed playwright-core package.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const api = "http://127.0.0.1:8413/api";
const root = "http://127.0.0.1:3002/";
const routes = ["home","transactions","advisor","reports","income","expenses","accounts","cash",
  "assistant","help","settings","calendar","budgets","debts","goals","subscriptions"];
const output = process.env.RIVA_QA_DIR;
assert(output && process.env.RIVA_DISPOSABLE_DB === "yes", "Requires disposable test services");

async function createFixture() {
  let token;
  async function request(path, body, method = body ? "POST" : "GET") {
    const response = await fetch(api + path, {
      method, redirect: "error", body: body && JSON.stringify(body),
      headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    });
    assert(response.ok, path + " " + response.status);
    return response.json();
  }
  const auth = await request("/auth/signup", {
    email: "qa" + Date.now() + "@example.com", business_name: "QA workspace",
    base_currency: "USD", password: crypto.randomUUID() + "Aa5",
  });
  token = auth.access_token;
  await request("/auth/me/profile", { first_name: "QA", last_name: "User" }, "PATCH");
  const business_id = auth.business.id;
  const prefix = "/businesses/" + business_id;
  const accounts = await request(prefix + "/accounts");
  const account = kind => accounts.find(row => row.account_type === kind).id;
  for (let i = 0; i < 45; i++) {
    const income = i % 4 !== 0;
    await request("/journal-entries", {
      business_id, currency: "USD", description: i === 44 ? "DistinctSearch" : "QA posting " + i,
      lines: [
        { account_id: account(income ? "asset" : "expense"), debit: "20.15" },
        { account_id: account(income ? "revenue" : "asset"), credit: "20.15" },
      ],
    });
  }
  for (const route of ["accounts", "transactions", "overview", "advisor"]) {
    const times = await Promise.all(Array.from({ length: 10 }, async () => {
      const start = performance.now();
      const value = await request(prefix + "/" + route);
      if (route === "advisor") {
        assert.equal(value.months[0].entries, 45);
        assert.equal(Number(value.months[0].profit), 423.15);
      }
      return Math.round(performance.now() - start);
    }));
    console.log(route, "10 concurrent reads, ms", times.sort((a,b) => a-b).join(","));
  }
  await request("/businesses", {name:"Second QA",language:"en",base_currency:"EUR"});
  await request("/auth/switch-business", {business_id});
  return token;
}

async function check(browser, token, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message.slice(0,100)));
  await page.addInitScript(({token,rtl}) => {
    localStorage.setItem("ledgerai.access_token", token);
    localStorage.setItem("ledgerai.locale", rtl ? "fa" : "en");
    localStorage.setItem("ledgerai.theme", rtl ? "light" : "dark");
  }, {token, rtl:width === 768});
  for (const route of routes) {
    await page.goto(root + route);
    await page.locator("#webapp-main-scroll").waitFor();
    await page.waitForTimeout(["home","reports"].includes(route) ? 1600 : 550);
    const main = page.locator("#webapp-main-scroll");
    const overflow = await main.evaluate(el => el.scrollWidth - el.clientWidth);
    const charts = await page.locator("svg.recharts-surface").count();
    console.log(width, route, "overflow", overflow, "charts", charts);
    if (overflow || ["home","transactions","advisor","reports"].includes(route))
      await page.screenshot({path: output + "/" + route + width + ".png"});
    if (overflow > 1) errors.push(route + " overflow " + overflow);
    if (route === "home" && width === 375) {
      await page.locator("main header button").first().click();
      await page.locator("dialog[open]").waitFor();
      await page.keyboard.press("Escape");
    }
    if (route === "accounts" && width === 375) {
      await page.getByRole("button",{name:"Add ledger account"}).click();
      const dialog = page.locator("dialog[open]");
      await dialog.locator("input[name=name]").fill("Ledger reserve");
      await dialog.locator("form button").click();
      await main.getByText("Ledger reserve",{exact:true}).waitFor();
      console.log("Account creation OK");
    }
    if (route === "transactions" && width !== 768) {
      const rows = page.locator(".book-row");
      assert.equal(await rows.count(), 40);
      await page.getByLabel("Next page").click();
      await page.waitForFunction(() => document.querySelectorAll(".book-row").length === 5);
      await rows.first().locator("summary").click();
      await page.locator(".book-row[open] button").first().click();
      await page.locator("dialog[open]").waitFor();
      await page.keyboard.press("Escape");
      await page.locator(".ledger-tools input").fill("DistinctSearch");
      await page.waitForFunction(() => document.querySelectorAll(".book-row").length === 1);
    }
    if (route === "advisor" && width !== 768) {
      if (width === 375) await page.locator(".adv-mobile").selectOption("goals");
      else await page.locator('a[href="#goals"]').click();
      const title = "QA objective " + width;
      await page.locator("input[name=title]").fill(title);
      await page.locator("input[name=target]").fill("240");
      await page.locator("form.adv-form button").first().click();
      await page.getByText(title,{exact:true}).waitFor();
      await page.reload();
      await page.getByText(title,{exact:true}).waitFor();
      const businesses = page.locator(".advisor-live > header select");
      await businesses.selectOption({label:"Second QA"});
      await page.waitForFunction(() => document.querySelector(".advisor-live > header select")?.selectedOptions[0]?.text === "Second QA");
      await page.locator("form.adv-form").waitFor();
      assert.equal(await page.getByText(title,{exact:true}).count(),0);
      await businesses.selectOption({label:"QA workspace"});
      await page.getByText(title,{exact:true}).waitFor();
      console.log(width, "Advisor switch OK");
    }
  }
  if (width === 375) {
    const endpoint = "**/api/businesses/*/transactions";
    await page.route(endpoint, route => route.abort());
    await page.goto(root + "income");
    await page.getByText("Try again").first().waitFor();
    await page.unroute(endpoint);
    await page.getByText("Try again").first().click();
    await page.locator(".book-row").first().waitFor();
    console.log("Retry OK");
    await page.route("**/api/auth/me", route => route.abort());
    await page.reload();
    await page.getByText("Try again").first().waitFor();
    await page.unroute("**/api/auth/me");
    await page.getByText("Try again").first().click();
    await page.locator(".book-row").first().waitFor();
    console.log("Auth recovery OK");
    await page.locator("main header button").first().click();
    const modal = page.locator("dialog[open]");
    await modal.locator(".entry-presets button").first().click();
    for (const select of await modal.locator("select").all()) await select.selectOption({index:1});
    const result = page.waitForResponse(r => r.url().endsWith("/api/chat/confirm") && r.request().method()==="POST");
    await modal.locator("button[type=submit]").click();
    assert((await result).ok());
    await modal.waitFor({state:"hidden"});
    await page.waitForFunction(() => document.querySelectorAll(".book-row").length===34);
    console.log("Manual post and list refresh OK");
  }
  await page.close();
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    if (process.env.RIVA_NAV_CHECK === "yes") return await require("./navigation-check.cjs")(browser, await createFixture(), root, output);
    for (const width of [375,768,1280]) {
      try { await check(browser, await createFixture(), width); }
      catch (e) { console.error(width, e.message); process.exitCode = 1; }
    }
  } finally { await browser.close(); }
})();
