// Render the very same volumetric mesh and material used on the landing page.
// Output is a native-cadence sequence, consumed by film.py.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const ts = require('../../frontend/node_modules/typescript');
const fs = require('node:fs');
const path = require('node:path');
const folder = process.env.RIVA_INSTRUMENT_FRAMES || '/tmp/riva-instrument-frames';
fs.mkdirSync(folder,{recursive:true});
const source = fs.readFileSync(path.resolve(__dirname,'../../frontend/components/landing/instrumentGL.ts'),'utf8');
const shader = ts.transpileModule(source.replace('export function buildInstrument','function buildInstrument'), {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None}}).outputText;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']});
  const page=await browser.newPage();
  await page.setContent('<canvas width="720" height="720"></canvas>');
  await page.addScriptTag({content:shader + `\nwindow.renderer = buildInstrument(document.querySelector('canvas').getContext('webgl',{antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true}));`});
  if(!await page.evaluate(()=>!!window.renderer)) throw Error('Could not initialize authentic RIVA WebGL object');
  for(const [name,count] of [['intro',480],['return',300]]){
    for(let i=0;i<count;i+=12){
      const files=await page.evaluate(({name,i,count})=>{
        const canvas=document.querySelector('canvas');
        const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
        return Array.from({length:Math.min(12,count-i)},(_,k)=>{
          const t=(i+k)/60;
          const p=name==='intro'?smooth(t/3.3):1-smooth(t/3.4);
          const yaw=name==='intro'?.16+.78*Math.sin(t*.62):.58*(1-smooth(t/4));
          const roll=name==='intro'?.16*Math.sin(t*.6):.22*(1-smooth(t/4));
          window.renderer.draw(yaw,roll,1+t*.67,p,1);
          return canvas.toDataURL('image/png').split(',')[1];
        });
      },{name,i,count});
      for(const [k,file] of files.entries()) fs.writeFileSync(path.join(folder,`${name}-${String(i+k).padStart(4,'0')}.png`),Buffer.from(file,'base64'));
      if(i%120===0) console.log(name,i,count);
    }
  }
  await browser.close();
})().catch(error=>{console.error(error);process.exitCode=1;});
