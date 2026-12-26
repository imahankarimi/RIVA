import gsap from "gsap";

// One score, sampled by the same frame as the WebGL instrument.
// Coordinates are fractions of the sticky viewport, mirrored in Persian.
export function connectedMotion(track:HTMLElement, rtl:boolean) {
  const stage = track.firstElementChild as HTMLElement;
  const w = stage.clientWidth, h = stage.clientHeight;
  const portrait = w/h <= 1.1;
  const direction = rtl ? -1 : 1;
  const nodes = (selector:string) => Array.from(stage.querySelectorAll<HTMLElement>(selector));
  const screens = nodes("[data-screen]");
  const pose = {x:portrait?.20:.82,y:portrait?.78:.72,size:.36,turn:0};
  const timeline = gsap.timeline({paused:true,defaults:{ease:"power2.inOut",lazy:false}});
  const duration = 10.6;
  const world = nodes("[data-world]");
  timeline.set(world,{rotationY:-31,rotationX:-15,rotation:0,skewX:0,scale:1.2},0)
    .to(world,
    {rotationY:14,rotationX:-20,scale:.90,duration:1.6},8.75)
    .fromTo(nodes("[data-fin]"),{scaleY:.04},{scaleY:1,duration:.85,stagger:.07},0)
    .fromTo(nodes("[data-progress]"),{scaleX:0},{scaleX:1,duration,ease:"none"},0)
    .to(pose,{x:.54,y:.7,size:.56,turn:.8,duration:1},0);

  nodes("[data-copy]").forEach((copy,i)=>{
    const start = i===0 ? 0 : i===5 ? 9.45 : 1+(i-1)*2;
    timeline.fromTo(copy,{opacity:0},{opacity:1,duration:.27},start)
      .fromTo(copy.querySelectorAll("em"),{yPercent:115},{yPercent:0,duration:.34,stagger:.04,ease:"power2.out"},start);
    if(i<5) timeline.to(copy,{opacity:0,duration:.24},start+.74);
  });

  // Fan the ledger and accounts behind the overview. Reports sit on its near edge.
  const final = portrait
    ? [[.27,.49,.43,19],[.73,.49,.43,-19],[.42,.70,.54,8],[.78,.78,.34,-14]]
    : [[.17,.54,.30,24],[.83,.54,.30,-24],[.48,.64,.46,5],[.78,.79,.28,-15]];
  screens.forEach((screen,i)=>{
    const start=1+i*2, side=i%2 ? -1 : 1;
    const width=screen.offsetWidth,height=screen.offsetHeight;
    const fit=(fw:number,fh:number)=>Math.min(w*fw/width,h*fh/height);
    const shot=(x:number,y:number,scale:number,angle:number,tilt:number)=>({
      x:(x-.5)*w*direction,y:(y-.5)*h,scale,rotation:0,skewX:0,skewY:0,rotationY:angle*direction,rotationX:tilt
    });
    const [fx,fy,fw,angle]=final[i] as [number,number,number,number];
    const end=shot(fx,fy,fit(fw,portrait?(i===2?.35:.23):.43),angle,-5);
    const floating=shot(portrait?.5:.5+side*.19,portrait?.64:[.58,.48,.51,.55][i]!,fit(portrait?.78:[.51,.49,.56,.52][i]!,.48),side*[-19,-24,-12,-16][i]!,i===1?10:4);
    const compact=w<960 && h<520;
    const close=shot(.5,compact?.56:.51,fit(.92,compact?.54:.66),0,0);
    const out=shot(portrait?.5:.5-side*.4,portrait?.79:.61,fit(.28,.29),side*32,-9);
    const content=screen.firstElementChild!;
    // Keep detail travel independent of chunk loading and chart measurement.
    const travel=(width<500?[94,320,340,76]:[86,215,238,0])[i]!;
    // Change the sight line with each chapter, pulling wider for Dashboard.
    timeline.to(world,{
      scale:[1.34,1.08,.72,1.16][i],rotationY:[-18,12,24,-15][i],
      rotationX:[-12,-23,-30,-16][i],duration:1.75
    },start-.12);
    timeline.set(screen,{xPercent:-50,yPercent:-50,rotation:0,skewX:0,skewY:0,zIndex:1},0)
      .fromTo(screen,{...shot(.5+side*[.42,.26,.12,.42][i]!,[.77,.26,.56,.56][i]!,fit(.23,.25),-45*side,16),opacity:0},
        {...floating,opacity:1,duration:.62},start-.24)
      .set(screen,{zIndex:4},start+.08)
      .to(screen,{...close,duration:[.56,.72,.63,.51][i]},start+.69)
      .fromTo(content,{y:0},{y:-travel,duration:.58},start+1.14)
      .fromTo(nodes("[data-caption]")[i]!,{opacity:0,y:18},{opacity:1,y:0,duration:.28},start+1.14)
      .to(nodes("[data-caption]")[i]!,{opacity:0,duration:.2},start+1.72)
      .to(content,{y:0,duration:.56},i===3?8.72:start+2.35)
      .to(pose,{x:portrait?(side===1?.88:.12):.5+side*.35,y:portrait?.79:.71,size:.55,turn:i+1.45,duration:.72},start-.14)
      .to(pose,{x:side===1?.87:.13,y:portrait?.82:i%2?.48:.69,size:.39,turn:i+1.86,duration:.65},start+.69);
    if(i<3) {
      timeline.to(screen,{...out,opacity:.29,duration:.7},start+1.68)
        .set(screen,{zIndex:1},start+2.25)
        .to(screen,{opacity:0,duration:.45},start+2.77)
        .to(screen,{...end,opacity:1,duration:.85},8.79+i*.23);
    } else {
      timeline.to(screen,{...shot(.63,.65,fit(.51,.46),-9,1),duration:.67},8.7)
        .to(screen,{...end,duration:.8},9.37);
    }
    timeline.set(screen,{zIndex:[1,1,3,4][i]},8.78+i*.23);
  });
  timeline.to(pose,{x:portrait?.12:.17,y:.845,size:.42,turn:2*Math.PI,duration:1.53},8.76);
  return {w,h,pose, timeline, sample(progress:number){
    timeline.time(progress*duration);
  }};
}
