// Start baseline and candidate production builds on loopback ports 3412 and 3413.
// Use fresh guest contexts so no authenticated content is captured.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");

async function sample(browser, width, theme, port) {
  const page = await browser.newPage({ viewport: {width, height: 900}, reducedMotion: "reduce" });
  try {
    await page.addInitScript(theme => {
      localStorage.setItem("ledgerai.theme", theme);
      window.metrics = {cls: 0};
      for (const type of ["largest-contentful-paint", "layout-shift"]) {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (type === "largest-contentful-paint") window.metrics.lcp = entry.startTime;
            else if (!entry.hadRecentInput) window.metrics.cls += entry.value;
          }
        }).observe({type, buffered: true});
      }
    }, theme);
    await page.goto("http://127.0.0.1:" + port + "/home");
    await page.locator("main h1").waitFor({timeout: 6000});
    await page.waitForTimeout(800);
    const metrics = await page.evaluate(() => ({
      ...window.metrics, load: performance.getEntriesByType("navigation")[0].loadEventEnd,
      heap: performance.memory?.usedJSHeapSize,
    }));
    console.log({width, theme, port, ...metrics});
    await page.addStyleTag({content:"main#webapp-main-scroll{visibility:hidden!important}"});
    await page.waitForTimeout(250);
    return (await page.screenshot()).toString("base64");
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({channel: "chrome"});
  try {
    const reader = await browser.newPage();
    for (const width of [375,768,1280,1440]) for (const theme of ["dark","light"]) {
      const before = await sample(browser,width,theme,3412);
      const after = await sample(browser,width,theme,3413);
      const diff = await reader.evaluate(async images => {
        const [a,b] = await Promise.all(images.map(async source => {
          const image = new Image();
          image.src = "data:image/png;base64," + source;
          await image.decode();
          const canvas = new OffscreenCanvas(image.width,image.height);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image,0,0);
          return ctx.getImageData(0,0,image.width,image.height).data;
        }));
        if (a.length !== b.length) throw Error("Viewport mismatch");
        let pixels = 0, max = 0;
        for (let i=0; i<a.length; i+=4) {
          let delta = 0;
          for (let j=i; j<i+4; j++) delta = Math.max(delta,Math.abs(a[j]-b[j]));
          if (delta) pixels++;
          max = Math.max(max,delta);
        }
        return {pixels,max};
      }, [before,after]);
      console.log(width,theme,diff);
      if (diff.pixels) process.exitCode = 1;
    }
  } finally { await browser.close(); }
})();
