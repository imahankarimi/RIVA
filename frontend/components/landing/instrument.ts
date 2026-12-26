import { createCore } from "./coreGL";
import { connectedMotion } from "./connectedMotion";
import gsap from "gsap";
import type { buildReach } from "./reachGL";
import { cameraTime, duration, intelligenceMotion } from "./intelligenceMotion";
import { buildInstrument } from "./instrumentGL";

function smooth(value:number) {
  const x=Math.min(1,Math.max(0,value));
  return x*x*(3-2*x);
}
const mix=(from:number,to:number,t:number)=>from+(to-from)*t;

export function instrument(root:HTMLElement){
  const element=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const canvas=root.querySelector<HTMLCanvasElement>("canvas[data-instrument]")!;
  const anchor=element("[data-anchor]");
  const story=element("#riva-ai");
  const compact=matchMedia("(prefers-reduced-motion: reduce), (max-height:519px), (min-width:960px) and (max-height:650px)");
  const coreCanvas=story.querySelector<HTMLCanvasElement>("[data-core]")!;
  let sideCore:ReturnType<typeof createCore>=null;
  let unsupported=false;
  let score:ReturnType<typeof intelligenceMotion>|undefined;
  const reach=element("#reach");
  const stage=reach.firstElementChild as HTMLElement;
  const titles=gsap.timeline({paused:true});
  reach.querySelectorAll("h2").forEach((title,i)=>{
    const start=[0,.365,.766][i]!;
    titles.fromTo(title,{opacity:0},{opacity:1,duration:.065},start)
      .fromTo(title.querySelectorAll("em"),{yPercent:110},{yPercent:0,duration:.09,stagger:.02,ease:"power2.out"},start);
    if(i<2)titles.to(title,{opacity:0,duration:.055},i===0?.285:.628);
  });
  let devices:ReturnType<typeof buildReach>=null;
  let loading=false,disposed=false,failed=false;
  const connected=element("#connected");
  const viewport=connected.firstElementChild as HTMLElement;
  let business:ReturnType<typeof connectedMotion>|undefined;
  const architecture=element("#architecture");
  const advisor=element("#advisor");
  const payment=element("#payment-track");
  const report=element("#visibility figure");
  const chapters=element("#platform");
  const trust=element("#technology");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  let gl:WebGLRenderingContext|null=null;
  let model:ReturnType<typeof buildInstrument>=null;
  let attempted=false;
  function initialize(){
    if(attempted || reduce.matches) return;
    attempted=true;
    gl=canvas.getContext("webgl",{antialias:true,premultipliedAlpha:false});
    model=gl && buildInstrument(gl);
  }
  let frame=0,idleFrame=0;

  // Repaint just the shared WebGL pass while resting. Never resample the
  // section timelines, layout or camera from the idle clock.
  function stopIdle(){
    cancelAnimationFrame(idleFrame);
    idleFrame=0;
  }

  // All poses are sampled from document geometry. No accumulated rotations,
  // elapsed time, springs or previous-frame state participate in a pose.
  function render(){
    frame=0;
    stopIdle();
    initialize();
    const w=document.documentElement.clientWidth,h=innerHeight;
    const mobile=w<=900 || (w<960 && h<=540),rtl=root.dir==="rtl";
    const a=anchor.getBoundingClientRect();
    story.toggleAttribute("data-static",compact.matches||unsupported||story.hasAttribute("data-core-lost"));
    if(score && (score.width!==story.clientWidth||score.height!==story.firstElementChild!.clientHeight)){score.revert();score=undefined;}
    const split=mobile && compact.matches && !reduce.matches && w>h && !unsupported && !story.hasAttribute("data-core-lost");
    story.toggleAttribute("data-split",split);
    if(!split && sideCore){
      sideCore.destroy();
      sideCore=null;
    }
    const scene=story.getBoundingClientRect();
    const animated=getComputedStyle(story.firstElementChild!).position==="sticky";
    const visible=scene.top<h && scene.bottom>0;
    if(animated && visible && !score && !story.hasAttribute("data-static")){
      score=intelligenceMotion(story);
      if(!score.supported){
        unsupported=true;
        story.setAttribute("data-static","");
        score.revert();
        score=undefined;
      }
    }
    if(!animated && score){score.revert();score=undefined;}
    const time=duration*Math.min(1,Math.max(0,-scene.top/Math.max(h,scene.height-story.firstElementChild!.clientHeight)));
    const beat=cameraTime(time);
    if(visible) score?.time(time);
    // In landscape, follow the ledger in a sticky side view while the
    // records and interactive answers scroll at their natural height.
    if(split && visible){
      sideCore ??= createCore(coreCanvas);
      if(sideCore) sideCore.draw(4.4*smooth(-scene.top/Math.max(1,scene.height-h)),rtl);
      else {
        unsupported=true;
        story.removeAttribute("data-split");
      }
    }
    const area=reach.getBoundingClientRect();
    const screen=stage.getBoundingClientRect();
    if(gl && model && !loading && area.top<3*h && area.bottom>-h && !reduce.matches){
      loading=true;
      import("./reachGL").then(({buildReach})=>{
        if(!disposed && gl && model){
          devices=buildReach(gl,schedule);
          failed=!devices;
          schedule();
        }
      }).catch(()=>{if(!disposed){failed=true;schedule();}});
    }
    const fallback=reduce.matches||!model||failed||!!devices?.unavailable;
    reach.toggleAttribute("data-still",fallback);
    const active=!fallback && area.top<h && area.bottom>0;
    const t=-area.top/Math.max(h,area.height-screen.height);
    if(active)titles.time(Math.max(0,t));
    const region=connected.getBoundingClientRect();
    const cinematic=region.height>viewport.clientHeight+1;
    if(business && (!cinematic || business.w!==viewport.clientWidth || business.h!==viewport.clientHeight)){
      business.timeline.revert();
      business=undefined;
    }
    const nearby=region.top<h*2 && region.bottom>-h;
    if(cinematic && nearby && !business)business=connectedMotion(connected,rtl);
    const progress=Math.min(1,Math.max(0,-region.top/Math.max(1,region.height-viewport.clientHeight)));
    if(nearby)business?.sample(progress);
    const track=payment.getBoundingClientRect();
    const chart=report.getBoundingClientRect();
    const list=chapters.getBoundingClientRect();
    const security=trust.getBoundingClientRect();
    const size=Math.min(a.width,a.height)*(mobile?1.02:1.13);
    const center=a.left+a.width/2;
    const startY=a.top+a.height/2;
    const still=reduce.matches;
    const enter=smooth((h-track.top)/h);
    const rest=Math.min(startY+scrollY,h*.53);
    const align=smooth((scrollY-(startY+scrollY-rest))/(h*.72));
    const journey=smooth(-track.top/Math.max(h,track.height-h));
    const compare=smooth((h-track.bottom)/h);
    const reports=smooth((h-chart.top)/(h*.74));
    const capabilities=smooth((h-list.top)/h);
    const read=smooth((h-list.top)/(list.height+h));
    const verify=smooth((h-security.top)/h);
    const end=smooth((h-security.bottom)/h);
    const side=(fraction:number)=>w*(rtl?1-fraction:fraction);
    let x=mix(center+size*.033,w*.5,align);
    let y=mix(Math.max(startY,rest),h*.51,align);
    let scale=mix(size,Math.min(w*.92,h*.94),align);
    let opacity=1,yaw=.16-align*.55,roll=.2*align,phase=align;
    const unit=Math.min(w,h);
    // Each cue inherits the previous shot, including its material phase.
    // Angles are unwrapped, so crossing a section never rewinds the strip.
    function move(amount:number,px:number,py:number,length:number,light:number,
                  heading:number,bank:number,wave:number){
      x=mix(x,side(px),amount);
      y=mix(y,h*py,amount);
      scale=mix(scale,length,amount);
      opacity=mix(opacity,light,amount);
      yaw=mix(yaw,heading,amount);
      roll=mix(roll,bank,amount);
      phase=mix(phase,wave,amount);
    }
    const runway=scene.top+scrollY;
    const opening=(scrollY-Math.max(0,runway-1.42*h))/h;
    const morph=smooth((opening-.40)/.52);
    const arrive=smooth((opening-.96)/.46);
    const focus=smooth((beat-.3)/1.3);
    const answer=smooth((beat-3.72)/.9);
    const reading=smooth((time-5)/5);
    // Withdraw along the core's shoulder, then follow the records to the desk.
    move(arrive,mobile?.86-.12*reading:.18-.09*focus+.18*answer,
      mobile?.19+.53*answer:.39+.19*focus+.18*reading,
      unit*(mobile?.29:.35-.1*focus+.15*answer),.62-.25*focus+.17*answer,
      -.68+.93*focus+.44*answer,.38-.67*focus+.52*reading,1.5+beat*.51+reading);

    // MacBook lid opens, phone rises, then both settle into the wide shot.
    const vertical=w/h<=1.1;
    const travel=smooth((h-area.top)/h);
    const open=smooth((t+.09)/.31),pan=smooth((t-.325)/.23),finish=smooth((t-.67)/.25);
    move(travel,vertical?.23-.04*open+.61*pan-.60*finish:.75+.11*open-.37*pan+.33*finish,
      vertical?.79-.19*open+.12*pan+.06*finish:.74-.23*open+.13*pan+.08*finish,
      unit*(.36+.10*open-.06*pan-.04*finish),.74,
      .72-.96*open-.62*pan+.98*finish,.25+.43*open-.94*pan+.32*finish,5+open+pan+finish);

    // The four panels own the orbit timing. The underlying stage occludes
    // the sculpture at the actual panel edges, including tilted corners.
    const join=smooth((h-region.top)/h);
    const pose=business?.pose;
    const cycle=2*Math.PI;
    const angle=pose?.turn??0;
    move(join,pose?.x??.83,pose?.y??.72,unit*(pose?.size??.3),.69,
      .12+angle,.06+.38*Math.sin(angle),8+.5*angle);

    const building=architecture.getBoundingClientRect();
    const stageProgress=(rect:DOMRect,node:HTMLElement)=>smooth(-rect.top/
      Math.max(h,rect.height-node.firstElementChild!.clientHeight));
    const build=stageProgress(building,architecture);
    const dock=smooth((build-.58)/.32);
    // Trace the exploded stack from the ledger edge to its upper corner.
    move(smooth((h-building.top)/h),.13+.73*build+.055*dock,
      .67-.34*Math.sin(Math.PI*build)+.09*dock,unit*(.26-.10*dock),.59,
      cycle+.34-.96*build,.22-.61*build,11.3+build);
    const desk=advisor.getBoundingClientRect();
    const review=stageProgress(desk,advisor);
    move(smooth((h-desk.top)/h),mobile?.82-.62*review:.91+.055*Math.sin(Math.PI*review)-.045*review,
      mobile?.89+.025*Math.sin(Math.PI*review):.29+.55*review,
      unit*(mobile?.28:.34+.1*review),.49,cycle-.68+review,-.34+.71*review,12.4+review);

    // Follow the payment from invoice to receipt, then frame the report.
    move(enter,.91-.82*journey,.29+.53*smooth(journey),unit*(mobile?.24:.28),.24,
      cycle+.48-.97*journey,.4-.82*journey,13.7+journey);
    move(compare,.012,.68,unit*.21,.18,cycle-.84,.18,14.95);
    move(reports,.94,Math.max(.14,Math.min(.72,chart.top/h+.21)),
      unit*(mobile?.24:.36),.35,cycle-.67,-.29,15.2);
    // Keep the reading column clear. Settle beside the signoff.
    move(capabilities,mobile?.94:.30+.07*read,.23+.56*read,unit*(mobile?.29:.31),.2,
      cycle-.24+.82*read,.14+.39*read,15.7+read);
    move(verify,mobile?.94:.36,.72,unit*.32,.16,cycle+.66,.28,17.1);
    move(end,mobile?.87:.77,mobile?.24:.28,unit*(mobile?.32:.39),.26,cycle+.16,0,17.8);
    if(still){
      x=center+size*.033;
      y=Math.max(startY,Math.min(startY+scrollY,scene.bottom-size*.5));
      scale=size;
      opacity=1-.81*smooth((h-scene.top)/h);
    }
    if(mobile && !active){
      // Keep the orbit inside the glass while the hero enters from below.
      x=Math.max(scale/2,Math.min(w-scale/2,x));
      if(arrive===1)y=Math.max(scale/2,Math.min(h-scale/2,y));
    }
    const left=x-scale/2,top=y-scale/2;
    const pixels=Math.min(mobile?768:1152,Math.ceil(size*Math.min(devicePixelRatio,1.65)));
    // Expand the same drawing buffer during the product shot. The instrument
    // keeps its screen-space bounds and shares depth testing with both meshes.
    const density=Math.min(devicePixelRatio,mobile?1.5:1.75,2048/Math.max(w,h));
    const width=active?Math.round(w*density):pixels,height=active?Math.round(h*density):pixels;
    if(model && canvas.width!==width)canvas.width=width;
    if(model && canvas.height!==height)canvas.height=height;
    canvas.style.width=canvas.style.height=scale+"px";
    canvas.style.transform=`translate3d(${left}px,${top}px,0)`;
    if(active){
      canvas.style.width=w+"px";
      canvas.style.height=h+"px";
      canvas.style.transform="none";
    }
    canvas.style.position=still?"absolute":"fixed";
    if(still)canvas.style.top=scrollY+"px";
    else canvas.style.top="0";
    canvas.toggleAttribute("data-poster",!model || still);
    if(!model || still){
      if(still && model && gl)gl.clear(gl.COLOR_BUFFER_BIT);
      canvas.style.backgroundImage="url(/instrument-logo.webp)";
      canvas.style.opacity=String(opacity);
      canvas.style.zIndex="1";
      return;
    }
    canvas.style.backgroundImage="none";
    canvas.style.opacity="1";
    canvas.style.zIndex="";
    const projection=active?[2*x/w-1,1-2*y/h,scale/w,scale/h]:undefined;
    const renderer=model;
    const amplitude=.31*smooth((morph-.72)/.28);
    function paint(now:number){
      // A periodic tide settles at the original phase twice per cycle.
      const tide=amplitude*Math.sin(now*Math.PI/5400);
      renderer.draw(yaw,roll,phase+tide,morph,opacity,projection);
      if(active)devices?.draw(w,h,screen.top,t,rtl);
    }
    let previous=performance.now();
    paint(previous);
    if(amplitude>0 && opacity>.3 && !document.hidden && !active){
      const breathe=(now:number)=>{
        if(disposed||document.hidden||reduce.matches||!model)return;
        if(now-previous>=1000/30-1){
          paint(now);
          previous=now;
        }
        idleFrame=requestAnimationFrame(breathe);
      };
      idleFrame=requestAnimationFrame(breathe);
    }
  }
  // Keep the first draw hidden through font layout and the initial trigger
  // refresh. Resample restored scroll before committing the one-time reveal.
  let revealFrame=0;
  function reveal(){
    cancelAnimationFrame(frame);
    render();
    canvas.dataset.ready=!reduce.matches && scrollY<=0 ? "hero" : "scene";
  }
  function scrollFrame(){schedule();}
  function schedule(){
    if(!frame) frame=requestAnimationFrame(render);
  }
  function lost(event:Event){event.preventDefault();model=null;devices?.destroy();devices=null;loading=false;schedule();}
  function restore(){model=gl && buildInstrument(gl);schedule();}
  const resize=new ResizeObserver(schedule);
  for(const node of [root,anchor,story,reach,connected,architecture,advisor,payment,report,chapters,trust])resize.observe(node);
  canvas.addEventListener("webglcontextlost",lost);
  canvas.addEventListener("webglcontextrestored",restore);
  window.addEventListener("scroll",scrollFrame,{passive:true});
  window.addEventListener("resize",schedule);
  document.addEventListener("visibilitychange",schedule);
  reduce.addEventListener("change",schedule);
  render();
  // Mobile browsers can restore scroll after hydration, around pageshow.
  function afterLoad(){
    document.fonts.ready.then(()=>{
      if(!disposed)revealFrame=requestAnimationFrame(()=>{revealFrame=requestAnimationFrame(reveal);});
    });
  }
  if(document.readyState==="complete")afterLoad();
  else window.addEventListener("pageshow",afterLoad,{once:true});
  // Only these two timelines cache physical left/right coordinates.
  // Resample at the current scroll position without replacing the GL scene.
  let direction = root.dir;
  function syncDirection(){
    if(direction === root.dir) return;
    direction = root.dir;
    score?.revert();
    score = undefined;
    business?.timeline.revert();
    business = undefined;
    cancelAnimationFrame(frame);
    render();
  }
  return {syncDirection,destroy(){
    disposed=true;
    window.removeEventListener("pageshow",afterLoad);
    cancelAnimationFrame(revealFrame);
    delete canvas.dataset.ready;
    sideCore?.destroy();
    devices?.destroy();
    business?.timeline.revert();
    titles.revert();
    score?.revert();
    resize.disconnect();
    cancelAnimationFrame(frame);
    stopIdle();
    canvas.removeEventListener("webglcontextlost",lost);
    canvas.removeEventListener("webglcontextrestored",restore);
    window.removeEventListener("scroll",scrollFrame);
    window.removeEventListener("resize",schedule);
    document.removeEventListener("visibilitychange",schedule);
    reduce.removeEventListener("change",schedule);
    model?.destroy();
  }};
}
