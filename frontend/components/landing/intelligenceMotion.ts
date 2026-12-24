import gsap from "gsap";
import { createCore } from "./coreGL";

export const duration=10;
// Reserve the second half for reading. Keep the existing camera spline and
// advance the instrument on that same clock, including the final handoff.
export function cameraTime(t:number){
  return t<5?t*.93:4.65+(t-5)*.07;
}

export function intelligenceMotion(track:HTMLElement){
  const select=gsap.utils.selector(track);
  const canvas=track.querySelector<HTMLCanvasElement>("[data-core]")!;
  const core=createCore(canvas);
  const rtl=track.closest("[dir]")?.getAttribute("dir")==="rtl";
  const score=gsap.timeline({paused:true,defaults:{ease:"power2.inOut"}});
  // Measure the resting positions before GSAP applies any start transforms.
  // These temporary figures carry actual ledger values across the handoffs.
  const layer=track.querySelector<HTMLElement>("[data-transfers]")!;
  const stage=layer.getBoundingClientRect();
  function transfer(from:string,to:string,at:number,end:number){
    const source=track.querySelector<HTMLElement>(from)!;
    const target=track.querySelector<HTMLElement>(to)!;
    const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();
    const figure=document.createElement("bdi");
    figure.dir="ltr";
    figure.textContent=source.textContent;
    layer.appendChild(figure);
    // GSAP owns the transform, so the chip's own width is applied here rather
    // than through the stylesheet's translate:-100% (which GSAP clears).
    const width=figure.getBoundingClientRect().width;
    const startX=(rtl?a.left:a.right)-(rtl?0:width);
    const endX=(rtl?b.left:b.right)-(rtl?0:width);
    const lift=at<3?-24:0;
    score.set(figure,{x:startX-stage.left,y:a.top-stage.top,opacity:0},0)
      .to(figure,{opacity:1,duration:.09},at)
      .to(figure,{x:endX-stage.left,y:b.top-stage.top+lift,duration:end-at-.11},at)
      .to(figure,{opacity:0,y:b.top-stage.top,duration:.12},end-.11);
  }
  transfer("[data-slip]:first-child dd","[data-pair]:nth-of-type(1) bdi",1.51,2.06);
  transfer("[data-slip]:nth-child(2) dl>div:last-child dd","[data-pair]:nth-of-type(2) bdi",1.6,2.17);
  transfer("[data-slip]:nth-child(3) dl>div:nth-child(2) dd","[data-pair]:nth-of-type(4) bdi",1.71,2.39);
  for(const n of [1,4])transfer(
    `[data-sheet] dl>div:nth-child(${n}) dd`,
    `[data-page] dl>div:nth-child(${n===1?4:5}) dd`,4.66+n*.018,5.27+n*.02);
  transfer("[data-page] dl>div:nth-child(2) dd","[data-page]:nth-child(4) footer bdi",5.69,6.17);
  select("[data-copy]").forEach((copy,i)=>{
    const line=copy.querySelector("span");
    if(i>0)score.from(copy,{opacity:0,duration:.19},i-.09)
      .from(line,{yPercent:106,duration:.29},i-.1);
    if(i<9)score.to(copy,{opacity:0,duration:.2},i+.73);
  });
  const slips=select("[data-slip]");
  const small=track.clientWidth<=900;
  slips.forEach((slip,i)=>{
    const left=i%2===0;
    const spread=rtl?(left?-5:34):(left?-32:8);
    score.from(slip,{
      x:small?0:spread*track.clientWidth/100,
      yPercent:small?(i<2?-16:18):(i===0?10:i===2?3:0),
      rotation:[-4,4,3,-3][i]!,duration:.62
    },.38+i*.055)
    .from(slip.querySelector("footer"),{opacity:i===3?1:0,duration:.26},.87+i*.09)
    .to(slip,{xPercent:left?45:-45,yPercent:i<2?52:-52,scale:.18,opacity:0,duration:.42},1.53+i*.055);
  });
  score.from(select("[data-allocation]"),{opacity:0,duration:.15,stagger:.042},.96)
    .fromTo(select("[data-key]"),{opacity:0},{opacity:1,duration:.2},.94)
    .to(select("[data-key]"),{opacity:0,duration:.18},1.53);
  const sheets=select("[data-sheet]");
  const matching=sheets[0]!,review=sheets[1]!;
  score.from(matching,{opacity:0,scale:.86,duration:.32},1.82);
  select("[data-pair]").forEach((pair,i)=>{
    const start=1.94+i*.11;
    score.from(pair,{opacity:0,duration:.16},start)
      .from(pair.querySelector("i"),{scaleX:0,duration:.22},start+.05)
      .from(pair.querySelector("div:last-of-type"),{opacity:0,duration:.17},start+.13);
  });
  score.from(matching.querySelector("p"),{opacity:0,duration:.18},2.52)
    .to(matching,{opacity:0,scale:.92,duration:.26},2.68)
    .fromTo(select("[data-chart]"),{opacity:0},{opacity:1,duration:.26},2.79)
    .to(select("[data-chart]"),{opacity:0,duration:.2},3.77)
    .from(review,{opacity:0,duration:.24},3.86)
    .from(review.querySelectorAll("dl>div"),{opacity:0,y:8,stagger:.07,duration:.17},3.97)
    .from(review.querySelector("p"),{opacity:0,duration:.19},4.41)
    .to(review,{opacity:0,duration:.27},4.68)
    .from(select("[data-report]"),{opacity:0,clipPath:"inset(0 0 91% 0)",duration:.42},4.78);
  select("[data-page]").forEach((page,i)=>{
    const at=i+5;
    score.from(page,{opacity:0,y:14,duration:.25},at-.06)
      .from(page.querySelectorAll("[data-line], p"),{opacity:0,stagger:.035,duration:.15},at+.04);
    if(i===1)score.from(page.querySelectorAll("i"),{scaleX:0,stagger:.045,duration:.25},at+.1);
    if(i<3)score.to(page,{opacity:0,y:-16,duration:.23},at+.72);
  });
  const ask=track.querySelector<HTMLElement>("[data-chat]")!;
  score.to(select("[data-report]"),{opacity:0,duration:.22},8.74)
    .from(select("[data-chat]"),{opacity:0,duration:.28},8.94)
    .from(select("[data-question]"),{opacity:0,y:14,duration:.32},8.98)
    .from(select("[data-answer]"),{opacity:0,duration:.23},9.22)
    .from(select("[data-answer] p"),{opacity:0,y:6,duration:.2,stagger:.08},9.29)
    .from(select("[data-answer] p strong"),{opacity:.35,duration:.16,stagger:.046},9.34)
    .from(select("[data-grow]"),{scaleX:0,duration:.29,stagger:.039},9.33)
    .from(select("[data-prompts]"),{opacity:0,y:8,duration:.21},9.51)
    .from(select("[data-close]"),{opacity:0,y:12,duration:.18},9.72)
    .from(select("[data-progress]"),{scaleX:0,duration,ease:"none"},0);
  // Resolve GSAP start transforms before the first paint and on reverse.
  score.time(.001).time(0);
  return {time(t:number){
    score.time(t);
    if(ask.inert!==(t<9.65))ask.inert=t<9.65;
    const camera=cameraTime(t);
    if(camera<4.58)core?.draw(camera,rtl);
    canvas.style.opacity=String(Math.min(1,Math.max(0,(4.58-camera)*1.65)));
    track.style.setProperty("--studio-light",canvas.style.opacity);
  },revert(){
    ask.inert=false;
    score.revert();
    layer.replaceChildren();
    for(const el of select("[data-lane]")) el.removeAttribute("style");
    canvas.style.opacity="";
    track.style.removeProperty("--studio-light");
    core?.destroy();
  },supported:!!core,width:track.clientWidth,height:canvas.clientHeight};
}
