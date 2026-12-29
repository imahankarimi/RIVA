import { heroPose } from "./heroTimeline";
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
  const hero=element("#top");
  const story=element("#riva-ai");
  const reach=element("#reach");
  let disposed=false;
  const connected=element("#connected");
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
    const scene=story.getBoundingClientRect();
    const area=reach.getBoundingClientRect();
    const region=connected.getBoundingClientRect();
    // Use the existing scroll frame for the comparison and its two boundaries.
    const inView=area.top<h && area.bottom>0;
    reach.toggleAttribute("data-playing",inView && !reduce.matches);
    if(inView && !reduce.matches){
      const enter=smooth((h-area.top)/(.65*h));
      const exit=smooth((h-area.bottom)/(.68*h));
      const draw=smooth((.79*h-area.top)/(.55*h));
      const pinned=w>900 && h>=740;
      const trend=pinned
        ? smooth((.04*h-area.top)/(.61*h))
        : smooth((.12*h-area.top)/(.33*h));
      reach.style.setProperty("--in",String(enter));
      reach.style.setProperty("--out",String(exit));
      reach.style.setProperty("--draw",String(draw));
      reach.style.setProperty("--trend",String(trend));
    }
    // Only the section boundary follows scroll. The answer has its own clock.
    if(region.bottom>0 && region.top<h){
      connected.style.setProperty("--handoff",String(reduce.matches ? 0 : smooth((h-region.bottom)/(.75*h))));
    }
    const track=payment.getBoundingClientRect();
    const chart=report.getBoundingClientRect();
    const list=chapters.getBoundingClientRect();
    const security=trust.getBoundingClientRect();
    const size=Math.min(a.width,a.height)*(mobile?1.02:1.13);
    const center=a.left+a.width/2;
    const startY=a.top+a.height/2;
    const still=reduce.matches;
    const poseHero = heroPose(hero);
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
    // Carry the shared mark into Reach from the former story's exit pose.
    move(arrive,mobile?.74:.27,mobile?.72:.58,unit*(mobile?.29:.40),
      .54,.69,.23,5);

    const travel=smooth((h-area.top)/h);
    const vertical=w/h<=1.1;
    move(travel,vertical?.20:.82,vertical?.79:.72,unit*.36,.74,.12,.06,8);

    const cycle=2*Math.PI;
    const join=smooth((h-region.bottom)/h);
    move(join,.83,.72,unit*.3,.69,.12,.06,8);

    const building=architecture.getBoundingClientRect();
    const stageProgress=(rect:DOMRect,node:HTMLElement)=>smooth(-rect.top/
      Math.max(h,rect.height-node.firstElementChild!.clientHeight));
    const build=stageProgress(building,architecture);
    const dock=smooth((build-.58)/.32);
    const desk=advisor.getBoundingClientRect();
    const review=stageProgress(desk,advisor);
    move(smooth((h-desk.top)/h),mobile?.82-.62*review:.91+.055*Math.sin(Math.PI*review)-.045*review,
      mobile?.89+.025*Math.sin(Math.PI*review):.29+.55*review,
      unit*(mobile?.28:.34+.1*review),.49,cycle-.68+review,-.34+.71*review,12.4+review);

    // Trace the exploded stack from the ledger edge to its upper corner.
    move(smooth((h-building.top)/h),.13+.73*build+.055*dock,
      .67-.34*Math.sin(Math.PI*build)+.09*dock,unit*(.26-.10*dock),.59,
      cycle+.34-.96*build,.22-.61*build,11.3+build);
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
    if(mobile){
      // Keep the orbit inside the glass while the hero enters from below.
      x=Math.max(scale/2,Math.min(w-scale/2,x));
      if(arrive===1)y=Math.max(scale/2,Math.min(h-scale/2,y));
    }
    const left=x-scale/2,top=y-scale/2;
    const pixels=Math.min(mobile?768:1152,Math.ceil(size*Math.min(devicePixelRatio,1.65)));
    if(model && canvas.width!==pixels)canvas.width=pixels;
    if(model && canvas.height!==pixels)canvas.height=pixels;
    canvas.style.width=canvas.style.height=scale+"px";
    canvas.style.transform=`translate3d(${left}px,${top}px,0)`;
    canvas.style.position=still?"absolute":"fixed";
    if(still)canvas.style.top=scrollY+"px";
    else canvas.style.top="0";
    // Crossfade the independent Hero into the existing story instrument.
    const handoff = still ? smooth((h-scene.top)/(.45*h)) : smooth((opening-.52)/.44);
    anchor.style.opacity=String(still ? 1-handoff : 1);
    hero.style.setProperty("--hero-leave", -poseHero.leave+"px");
    hero.style.setProperty("--hero-exit", String(still ? 0 : poseHero.copyFade));
    hero.style.setProperty("--hero-lift", String(still ? 0 : poseHero.lift));
    if (!hero.hasAttribute("data-positioned")) hero.setAttribute("data-positioned", "");
    // Keep the shared canvas clear of the ecosystem and picture.
    opacity*=handoff*travel*join;
    const arrival = (h-scene.top)/h;
    story.style.setProperty("--entry", String(still ? 1 : smooth(arrival/.29)));
    story.style.setProperty("--detail", String(still ? 1 : smooth((arrival-.16)/.27)));
    story.style.setProperty("--network", String(still ? 1 : smooth((arrival-.32)/.37)));
    story.style.setProperty("--gather", String(still ? 0 : poseHero.gather));
    story.style.setProperty("--exit", String(still ? 0 : travel));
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
    const renderer=model;
    const amplitude=.31*smooth((morph-.72)/.28);
    function paint(now:number){
      // A periodic tide settles at the original phase twice per cycle.
      const tide=amplitude*Math.sin(now*Math.PI/5400);
      renderer.draw(yaw,roll,phase+tide,morph,opacity);
    }
    let previous=performance.now();
    paint(previous);
    if(amplitude>0 && opacity>.3 && !document.hidden){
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
  function schedule(){
    if(!frame) frame=requestAnimationFrame(render);
  }
  function lost(event:Event){event.preventDefault();model=null;schedule();}
  function restore(){model=gl && buildInstrument(gl);schedule();}
  const resize=new ResizeObserver(schedule);
  for(const node of [root,hero,anchor,story,reach,connected,architecture,advisor,payment,report,chapters,trust])resize.observe(node);
  canvas.addEventListener("webglcontextlost",lost);
  canvas.addEventListener("webglcontextrestored",restore);
  window.addEventListener("pageshow",schedule);
  window.addEventListener("scroll",schedule,{passive:true});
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
  let direction = root.dir;
  function syncDirection(){
    if(direction === root.dir) return;
    direction = root.dir;
    cancelAnimationFrame(frame);
    render();
  }
  return {syncDirection,destroy(){
    disposed=true;
    window.removeEventListener("pageshow",afterLoad);
    cancelAnimationFrame(revealFrame);
    delete canvas.dataset.ready;
    resize.disconnect();
    cancelAnimationFrame(frame);
    stopIdle();
    canvas.removeEventListener("webglcontextlost",lost);
    canvas.removeEventListener("webglcontextrestored",restore);
    window.removeEventListener("pageshow",schedule);
    window.removeEventListener("scroll",schedule);
    window.removeEventListener("resize",schedule);
    document.removeEventListener("visibilitychange",schedule);
    reduce.removeEventListener("change",schedule);
    model?.destroy();
  }};
}
