// Run the original and updated production builds on ports 3412 and 3413.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const assert = require("node:assert/strict");
const dir = process.env.RIVA_QA_DIR;
(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const theme of ["dark","light"]) {
      let baseline;
      for (const port of [3412,3413]) {
        const page = await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        page.setDefaultTimeout(5000);
        await page.addInitScript(t => localStorage.setItem("ledgerai.theme",t),theme);
        await page.goto("http://127.0.0.1:"+port+"/home");
        const bar = page.locator(".riva-tabbar");
        const tabs = bar.locator(".lg-tab");
        const lens = bar.locator(".lg-tab-lens");
        await bar.waitFor();
        await page.waitForTimeout(800);
        const box = await bar.boundingBox();
        if (!baseline) baseline = box;
        assert.deepEqual(box,baseline);
        const shot = async state => {
          if (dir) await page.screenshot({path:dir+"/"+theme+port+state+".png",
            clip:{x:0,y:620,width:390,height:100}});
        };
        await shot("rest");
        const slot = await tabs.first().boundingBox();
        await page.mouse.move(slot.x+slot.width/2,slot.y+20);
        await page.mouse.down();
        await page.waitForTimeout(480);
        await shot("lift");
        const lifted = await lens.boundingBox();
        console.log(port,theme,box,lifted);
        await page.mouse.up();
        if (port === 3413) {
          assert(Math.abs(lifted.width-slot.width-24)<1);
          await page.evaluate(()=>{
            window.issues = new Set();
            const nav = document.querySelector(".riva-tabbar");
            function frame(){
              const labels = nav.querySelectorAll(".lg-tab .lg-tab-label");
              if (!nav.isConnected || labels.length !== 5) issues.add("mount");
              for (const el of nav.querySelectorAll(".lg-tab .lg-tab-icon,.lg-tab .lg-tab-label")){
                const style = getComputedStyle(el);
                if (!el.getBoundingClientRect().width || style.visibility !== "visible" ||
                  +style.opacity < .95 || style.color.endsWith(", 0)")) issues.add("visibility");
              }
              requestAnimationFrame(frame);
            }
            frame();
          });
          const cash = await tabs.nth(1).boundingBox();
          await page.mouse.down();
          await page.mouse.move(cash.x+cash.width/2,cash.y+20,{steps:10});
          await page.waitForTimeout(300);
          const dragged = await lens.boundingBox();
          assert(Math.abs(dragged.x+dragged.width/2-cash.x-cash.width/2)<2);
          assert.equal(await tabs.first().getAttribute("aria-current"),"page");
          await page.mouse.up();
          await page.waitForURL("**/cash");
          await page.goBack();
          await page.waitForURL("**/home");
          await tabs.first().focus();
          await page.keyboard.press("End");
          await page.keyboard.press("Enter");
          await page.locator(".riva-more[open]").waitFor();
          await page.keyboard.press("Escape");
          for (const width of [320,390,600]) {
            await page.setViewportSize({width,height:720});
            for(const route of ["cash","assistant","reports","home"]) {
              const link = bar.locator('[href="/'+route+'"]');
              await link.click();
              await page.waitForURL("**/"+route);
              assert.equal(await link.getAttribute("aria-current"),"page");
            }
            await tabs.last().click();
            await page.locator(".riva-more[open]").waitFor();
            await page.keyboard.press("Escape");
            await page.locator(".riva-more[open]").waitFor({state:"detached"});
          }
          // Interrupt the lift before the transition has time to finish.
          for (const index of [1,3,2,0,1,0]) {
            const target = await tabs.nth(index).boundingBox();
            await page.mouse.click(target.x+target.width/2,target.y+20,{delay:30});
          }
          await page.waitForURL("**/home");
          await bar.locator('a[href="/home"][aria-current="page"]').waitFor();
          const touch = await page.context().newCDPSession(page);
          const target = await tabs.nth(2).boundingBox();
          await touch.send("Input.dispatchTouchEvent", {type:"touchStart",touchPoints:[
            {x:target.x+target.width/2,y:target.y+20}
          ]});
          await page.waitForTimeout(300);
          await touch.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
          await page.waitForTimeout(350);
          const home = await tabs.first().boundingBox();
          const settled = await lens.boundingBox();
          assert(Math.abs(home.x-settled.x)<1 && Math.abs(home.width-settled.width)<1);
          assert.equal(await tabs.first().getAttribute("aria-current"),"page");
          const point = b => ({x:b.x+b.width/2,y:b.y+20});
          const dispatch = (type, ...touchPoints) => touch.send("Input.dispatchTouchEvent",{type,touchPoints});
          const historyBefore = await page.evaluate(()=>history.length);
          await dispatch("touchStart",point(home));
          await page.waitForTimeout(200);
          await dispatch("touchMove",point(target));
          await page.waitForTimeout(350);
          const held = await lens.boundingBox();
          assert(Math.abs(held.x+held.width/2-point(target).x)<2);
          await dispatch("touchEnd");
          await page.waitForURL("**/assistant");
          await page.waitForTimeout(250);
          assert.equal(await page.evaluate(()=>history.length),historyBefore+1);
          await page.goBack();
          await page.waitForURL("**/home");
          await page.emulateMedia({reducedMotion:"reduce"});
          await tabs.first().focus();
          await page.keyboard.down("Enter");
          await page.keyboard.up("Enter");
          await page.waitForTimeout(300);
          assert.equal(await lens.evaluate(el=>getComputedStyle(el).transform.split(",")[0]),"matrix(1");
          assert.deepEqual(await page.evaluate(()=>[...issues]),[]);
          assert.deepEqual(errors,[]);
        }
        await page.close();
      }
    }
  } finally {await browser.close();}
})();
