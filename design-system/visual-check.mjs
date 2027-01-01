#!/usr/bin/env node
/** Optional, read-only visual smoke. Requires an already running local RIVA
 * app and installed playwright-core (the project's existing workspace-QA
 * scripts use the same optional tool). Never calls a deployed site or sends
 * credentials. Captures public landing, login, and explicitly demo Advisor.
 * Screenshot differences are review prompts, not flaky pixel-equality gates. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";

const base = new URL(process.env.RIVA_QA_BASE_URL || "http://127.0.0.1:3000");
assert(["127.0.0.1","localhost","[::1]"].includes(base.hostname) && base.protocol === "http:" && !base.username && !base.password, "Visual check requires a local loopback HTTP server.");
assert(process.env.RIVA_QA_DIR, "Set RIVA_QA_DIR to a dedicated screenshot output directory.");
const locale = process.env.RIVA_QA_LOCALE || "en";
const theme = process.env.RIVA_QA_THEME || "dark";
assert(["en", "fa"].includes(locale), "RIVA_QA_LOCALE must be en or fa.");
assert(["light", "dark"].includes(theme), "RIVA_QA_THEME must be light or dark.");
const profileSuffix = locale === "en" && theme === "dark" ? "" : `-${locale}-${theme}`;
const out=resolve(process.env.RIVA_QA_DIR);await mkdir(out,{recursive:true});
const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const browser=await chromium.launch({executablePath:process.env.RIVA_QA_CHROMIUM || undefined, headless:true});
const routes = [{path:"/",name:"landing",heading:/Beyond Accounting|حسابداری/},{path:"/login",name:"login",heading:locale === "fa" ? /ورود/ : /Login/}];
if(process.env.RIVA_QA_ADVISOR_DEMO === "yes")routes.push({path:"/advisor-demo",name:"advisor-demo",heading:/Business overview/});
if (process.env.RIVA_QA_GUEST === "yes") {
  assert(process.env.RIVA_QA_ADVISOR_DEMO !== "yes", "Guest checks target webapp; Advisor demo targets desktop.");
  routes.push(
    { path: "/home", name: "guest-home", heading: locale === "fa" ? /خانه/ : /Overview/, guest: true },
    { path: "/cash", name: "guest-cash", heading: locale === "fa" ? /پول نقد/ : /Cash/, guest: true },
    { path: "/reports", name: "guest-reports", heading: locale === "fa" ? /گزارش‌ها/ : /Reports/, guest: true },
    { path: "/advisor", name: "guest-advisor", heading: locale === "fa" ? /مشاور RIVA/ : /RIVA Advisor/, guest: true },
  );
}
const widths=[375,768,1280];
const results=[];
const checksum=buf=>createHash("sha256").update(buf).digest("hex");
let failures=0;
try {
 for(const width of widths)for(const reducedMotion of ["no-preference","reduce"]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion,locale:locale === "fa" ? "fa-IR" : "en-US",colorScheme:theme,serviceWorkers:"block"});
  await context.addInitScript(({ locale, theme }) => {
    localStorage.setItem("ledgerai.locale", locale);
    localStorage.setItem("ledgerai.theme", theme);
  }, { locale, theme });
  // Only public pages on the tested loopback origin may be requested. Prevent
  // optional telemetry, remote assets, and any accidental API calls to live systems.
  await context.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  for(const route of routes){
   const page=await context.newPage();
   const errors=[];page.on("pageerror",error=>errors.push(String(error.message).slice(0,200)));
   const label=`${route.name}-${width}-${reducedMotion}${profileSuffix}`;
   try {
    const response=await page.goto(new URL(route.path,base).href,{waitUntil:"domcontentloaded",timeout:45000});
    assert(response?.ok(),`${route.name} HTTP ${response?.status()}`);
    await page.getByRole("heading",{name:route.heading}).first().waitFor({state:"visible",timeout:20000});
    await page.waitForFunction(({ locale, theme }) => document.documentElement.dataset.locale === locale &&
      document.documentElement.dir === (locale === "fa" ? "rtl" : "ltr") &&
      document.documentElement.classList.contains("dark") === (theme === "dark"), {locale, theme});
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-riva-entry"));
    // Desktop marketing loads the canvas renderer asynchronously. A heading
    // alone can be visible before either the artwork or its fallback is ready.
    const hero = page.locator("#top [data-anchor] canvas");
    let artwork = "not applicable";
    if (route.name === "landing" && await hero.count()) {
      await page.locator("#top [data-anchor] canvas[data-live], #top [data-anchor] canvas[data-fallback]").first().waitFor({state:"attached",timeout:20000});
      artwork = await hero.evaluate(element => element.hasAttribute("data-live") ? "canvas" : "fallback");
      if (artwork === "fallback") await page.locator("#top [data-anchor] canvas + svg").waitFor({state:"visible"});
    }
    // Re-check the specific heading after the entry loader and artwork settle.
    const heading = page.getByRole("heading",{name:route.heading}).first();
    await heading.waitFor({state:"visible",timeout:20000});
    if (route.guest) await page.getByText(locale === "fa" ? "در حال کاوش در ریوا هستید" : "You're exploring RIVA", {exact:true}).and(page.locator(":visible")).first().waitFor({state:"visible",timeout:20000});
    const png=await page.screenshot({path:join(out,label+".png"),animations:"disabled"});
    const metrics=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
    metrics.heading = await heading.isVisible();
    const current=checksum(png);let reference="not supplied";
    if(process.env.RIVA_QA_BASELINE_DIR){try{const prior=await readFile(join(resolve(process.env.RIVA_QA_BASELINE_DIR),label+".png"));reference=checksum(prior)===current?"identical":"visual review required";}catch{reference="missing baseline";}}
    assert(metrics.heading,"No visible heading");assert(metrics.scrollWidth<=metrics.viewport+2,`Horizontal overflow: ${metrics.scrollWidth} > ${metrics.viewport}`);
    assert.equal(errors.length,0,errors.join("; "));
    results.push({route:route.name,width,reducedMotion,status:"pass",locale,theme,artwork,metrics,screenshot:label+".png",sha256:current,reference});
   }catch(error){failures++;results.push({route:route.name,width,reducedMotion,status:"fail",locale,theme,error:String(error.message).slice(0,500)});}
   finally{await page.close();}
  }
  await context.close();
 }
}finally{await browser.close();await writeFile(join(out,"report.json"),JSON.stringify({results,failures,limitations:"Public/demo and optional signed-out guest smoke only. Locale/direction and theme are requested and verified on the document; full translation, authenticated data and accessibility require additional review. Compare visual differences manually."},null,2)+"\n");}
console.log(`RIVA visual smoke: ${results.length-failures}/${results.length} passed; ${failures} failures. Report: ${join(out,"report.json")}`);
if(failures)process.exitCode=1;
