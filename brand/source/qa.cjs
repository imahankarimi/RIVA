// Run against the two local development servers. No authenticated data is read.
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']});
 const output=path.resolve(__dirname,'../exports/qa');fs.mkdirSync(output,{recursive:true});
 const report=[];
 for(const [name,viewport,reducedMotion] of [['desktop',{width:1440,height:900},'no-preference'],['mobile',{width:390,height:844},'no-preference'],['reduced',{width:390,height:844},'reduce']]){
  const page=await browser.newPage({viewport,reducedMotion,deviceScaleFactor:1,isMobile:name!=='desktop',hasTouch:name!=='desktop'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:3100/',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForTimeout(1000);
  for(const id of ['top','riva-ai','reach','connected','architecture','advisor','payment','visibility','platform','film','technology']){
   if(!(await page.locator('#'+id).count()))continue;
   await page.locator('#'+id).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));await page.waitForTimeout(220);
   const check=await page.evaluate(()=>({document:document.documentElement.scrollWidth,viewport:innerWidth,canvas:document.querySelector('[data-instrument]')?.getAttribute('data-ready'),scrollY:Math.round(scrollY)}));
   report.push({name,section:id,...check,errors:[...errors]});
   if(['top','riva-ai','film'].includes(id))await page.screenshot({path:path.join(output,`${name}-${id}.png`)});
  }
  await page.locator('#film').scrollIntoViewIfNeeded();
  await page.locator('#film button').click();
  const video=page.locator('#film video');await video.waitFor();
  await page.waitForTimeout(1000);
  report.push({name,video:await video.evaluate(v=>({readyState:v.readyState,duration:v.duration,error:v.error?.message,paused:v.paused}))});
  await page.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const route of ['home','cash','income','expenses','accounts','reports','assistant','budgets','goals','debts','subscriptions','calendar','settings']){
  await page.goto('http://127.0.0.1:3101/'+route,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForTimeout(350);
  report.push({route, ...(await page.evaluate(()=>({document:document.documentElement.scrollWidth,viewport:innerWidth,title:document.title}))),errors:[...errors]});
  if(['home','reports','assistant'].includes(route))await page.screenshot({path:path.join(output,`pwa-${route}.png`)});
 }
 fs.writeFileSync(path.join(output,'browser-report.json'),JSON.stringify(report,null,2));
 await browser.close();console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
