import { createBurst } from "./heroBurst";
import {
  BufferGeometry, Float32BufferAttribute, LineSegments, OrthographicCamera,
  ExtrudeGeometry, Mesh, Shape, Path, Points, Scene, ShaderMaterial, WebGLRenderer,
} from "three";

import { burstAmount, heroPose } from "./heroTimeline";
import { contours, landMask } from "./heroAtlas";

// Families: orbital filaments, intake, output, land and graticule.
// Both passes sample the same field so travelling points stay on their rails.
const vertexShader = `
uniform float clockTime, pixel, compact, night, shimmer, intensity;
varying vec4 ink;
void main(){
  float lane=position.y, family=position.z;
  float t=clockTime;
  float u=position.x;
  float seed=fract(lane*153.73);
  #ifdef BEAD
    if(family<2.5) u=fract(u+t*(family<.5 ? .035 : .105+.035*seed));
  #endif
  float a=6.2831853*u;
  float v=lane-.5;
  float depth, alpha, light;
  float foreground=0.;
  vec2 p;
  vec3 navy=mix(vec3(.016,.14,.32),vec3(.09,.43,.85),night);
  vec3 cyan=mix(vec3(.0,.69,.76),vec3(.26,.94,1.),night);
  vec3 blue=mix(vec3(.025,.31,.93),vec3(.15,.55,1.),night);
  vec3 color;
  if(family>4.5){
    // A soft atmospheric edge, drawn as concentric contours.
    p=(.766+lane*.037)*vec2(cos(a),sin(a));
    depth=-.7;
    color=mix(blue,cyan,.5+.48*sin(a+.18*t));
    alpha=(.15+.13*cos(a*2.-t*.23))*exp(-lane*5.);
  }else if(family>2.5){
    float lon=u-.35-t*.048;
    float lat=lane;
    vec3 globe=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));
    float lean=-.26+.055*sin(.18*t);
    globe.yz=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*globe.yz;
    globe.xy=mat2(.974,-.226,.226,.974)*globe.xy;
    depth=globe.z;
    p=.766*globe.xy;
    float rim=pow(1.-abs(depth),1.6);
    color=mix(blue,cyan,.52+.42*globe.y+.3*rim);
    alpha=(.095+.72*smoothstep(-.06,.4,depth))*(.84+.16*seed);
    if(family>3.5) alpha*=.23;
    alpha*=smoothstep(.19,.59,length(p));
    gl_PointSize=pixel*(1.6+1.25*depth+.4*seed);
  }else if(family<.5){
    // Inclined orbits intersect the data plane at the mark's two tips.
    float angle=a+.08*sin(.25*t+lane*2.);
    float r=.83+.17*v;
    depth=sin(angle);
    p=vec2(r*cos(angle),(.34+.17*v)*depth);
    float tilt=.38+.21*v+.09*sin(t*.17);
    p=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p;
    light=.5+.5*cos(angle*2.-t*.45+lane*2.);
    color=mix(blue,cyan,light);
    alpha=(.045+.28*light*light)*smoothstep(.35,.68,length(p));
    if(lane>.94) color=vec3(.99,.69,.34);
    if(lane<.22){
      foreground=smoothstep(.35,.8,-depth);
      alpha+=foreground*.23;
      color=mix(cyan,blue,lane*3.);
    }
  }else{
    bool incoming=family<1.5;
    float d=incoming ? 1.-u : u;
    depth=.5*sin(lane*47.);
    float spread=incoming ? v*.94+.14*sin(lane*43.+t*.26+3.*d) :
      v*.54+.063*floor(lane*4.)-.095;
    float side=incoming?-1.:1.;
    p.x=side*(.35+d*(.84-.11*compact));
    p.y=side*(.29*d+.08*sin(d*5.+t*.18)*d)+spread*smoothstep(0.,1.,d);
    p.y+=side*.055*sin(d*5.2)*v;
    alpha=smoothstep(.04,.27,d)*(1.-smoothstep(.68,1.,d));
    color=mix(blue,cyan,lane);
    if(seed>.9)color=vec3(.99,.65,.31);
    #ifndef BEAD
      alpha*=incoming ? .095 : .59;
    #endif
  }
  #ifdef BEAD
    if(family<2.5){
      float glint=sin(26.*u+lane*37.-shimmer*3.);
      alpha=min(1.,alpha*1.65)*(1.+intensity*(glint-.5)*.24);
      gl_PointSize=pixel*(family<.5 ? 2. : 1.5+seed*2.5);
    }
  #endif
  ink=vec4(color,alpha);
  gl_Position=vec4(p*vec2(.842+.05*compact,1.),mix(-.36*depth,-.88,foreground),1.);
}`;

const fragmentShader = `
varying vec4 ink;
void main(){
  gl_FragColor=ink;
  #ifdef BEAD
    gl_FragColor.a*=1.-smoothstep(.28,.5,length(gl_PointCoord-.5));
  #endif
}`;

function field(small: boolean) {
  const lines: number[] = [], beads: number[] = [];
  const mask=atob(landMask);
  for(let j=0;j<144;j++){
    const lat=Math.PI*((j+.5)/144-.5);
    const count=Math.round((small?190:288)*Math.cos(lat));
    for(let i=0;i<count;i++){
      const u=(i+.5)/count;
      const bit=j*288+Math.floor(u*288);
      if(mask.charCodeAt(bit>>3)&(1<<(bit%8))) beads.push((u-.5)*Math.PI*2,lat,3);
    }
  }
  for(let ring=0;ring<23;ring++){
    for(let i=0;i<120;i++){
      for(const f of [i/120,(i+1)/120]){
        if(ring<12)lines.push(ring*Math.PI/6,Math.PI*(f-.5),4);
        else lines.push(f*Math.PI*2,(ring-17)*Math.PI/12,4);
      }
    }
  }
  for(let i=0;i<16;i++){
    for(let j=0;j<180;j++)lines.push(j/180,i/16,5,(j+1)/180,i/16,5);
  }
  const counts = small ? [14, 23, 16] : [25, 38, 24];
  counts.forEach((count, family) => {
    const steps = family ? 64 : small ? 180 : 300;
    for (let i = 0; i < count; i++) {
      const lane = i / count;
      for (let j = 0; j < steps; j++) {
        lines.push(j / steps, lane, family, (j+1) / steps, lane, family);
      }
      const n = family === 1 ? 15 : 6;
      for (let j = 0; j < n; j++) {
        beads.push((j + (family === 2 ? 0 : (i*0.618+j*.37)%1))/n, lane, family);
      }
    }
  });
  return [lines, beads].map(data => new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(data, 3)));
}

// A shallow machined edge catches a moving key light. The face is shaded
// in local coordinates so the highlights stay attached during parallax.
function symbol(uniforms: Record<string,{value:number}>) {
  const shape=new Shape();
  contours.forEach((coords,i)=>{
    const path=i===0 ? shape : new Path();
    for(let j=0;j<coords.length;j+=2){
      const x=(coords[j]!-101.4095)*.0046;
      const y=(73.5-coords[j+1]!)*.0046;
      if(j===0)path.moveTo(x,y);
      else path.lineTo(x,y);
    }
    path.closePath();
    if(i)shape.holes.push(path);
  });
  const geometry=new ExtrudeGeometry(shape,{
    depth:.082,bevelSegments:3,bevelSize:.003,bevelThickness:.004,
  });
  geometry.translate(0,0,-.041);
  const material=new ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform float clockTime,compact;
      varying vec3 localPos,n;
      void main(){
        float t=clockTime;
        float a=-.21+.19*sin(t*.27), b=.17+.12*cos(t*.23);
        mat3 turn=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a))
          *mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b));
        localPos=position;
        n=turn*normal;
        vec3 p=turn*position;
        p.xy*=1.+p.z*.31;
        gl_Position=vec4(p.xy*vec2(.842+.05*compact,1.),-.65-.45*p.z,1.);
      }`,
    fragmentShader:`
      uniform float clockTime,night;
      varying vec3 localPos,n;
      void main(){
        vec3 N=normalize(n);
        float key=dot(N,normalize(vec3(-.5,.75,.66)));
        float x=localPos.x,y=localPos.y;
        float sweep=x+.72*y+.34*sin(clockTime*.37);
        float glint=exp(-19.*sweep*sweep);
        float side=.5+.5*cos(17.*x-11.*y+.38*clockTime);
        vec3 base=mix(vec3(.015,.16,.34),vec3(.0,.68,.78),.52+y+.23*glint);
        vec3 pearl=mix(vec3(.04,.49,.59),vec3(.92,1.,1.),night);
        vec3 face=mix(base,pearl,clamp(.53+y+.32*glint+.11*side,0.,1.));
        vec3 rim=mix(vec3(.01,.08,.23),vec3(.1,.85,.98),.16+.43*side+.35*key);
        vec3 col=mix(rim,face,smoothstep(.78,.93,N.z));
        col+=vec3(.55,.74,.83)*pow(max(0.,key),12.);
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const mesh=new Mesh(geometry,material);
  mesh.frustumCulled=false;
  return mesh;
}

export function mountFlow(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 700px)");
  const limited = navigator.hardwareConcurrency <= 4;
  const hero = canvas.closest<HTMLElement>("#top")!;
  const burst = createBurst(limited || narrow.matches);
  const uniforms = {
    shimmer: { value: 0 }, intensity: { value: 0 },
    clockTime: { value: 0 }, pixel: { value: 1 },
    compact: { value: 0 }, night: { value: 0 },
  };
  const makeMaterial = (points: boolean) => new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
    defines: points ? { BEAD: 1 } : {},
  });
  const rails = new LineSegments(new BufferGeometry(), makeMaterial(false));
  const dots = new Points(new BufferGeometry(), makeMaterial(true));
  rails.frustumCulled = dots.frustumCulled = false;
  const mark=symbol(uniforms);
  scene.add(rails, dots, mark);
  let frame = 0, last = 0, slow = 0, cap = 2;
  let visible = false, lost = false, failed = false;
  renderer.debug.onShaderError = () => { failed = true; };

  const anchor=canvas.parentElement!;
  const poster=canvas.nextElementSibling!;
  // Start on the first drawable frame, after module loading and layout.
  let started: number | undefined;
  let expanded=false, lastScroll=0;
  function placeArt() {
    const rect = poster.getBoundingClientRect();
    canvas.style.setProperty("--art-x", rect.left+"px");
    canvas.style.setProperty("--art-y", rect.top+"px");
    canvas.style.setProperty("--art-width", rect.width+"px");
    canvas.style.setProperty("--art-height", rect.height+"px");
  }
  function size() {
    if (!expanded && !reduced.matches) placeArt();
    const ratio = Math.min(devicePixelRatio, cap, expanded ? 1.5 : 2, limited ? 1.25 : 2);
    uniforms.pixel.value = ratio * (narrow.matches ? .78 : 1);
    const w=canvas.clientWidth, h=canvas.clientHeight;
    // Assigning even the same dimensions clears the WebGL framebuffer.
    if (canvas.width !== Math.floor(w*ratio) || canvas.height !== Math.floor(h*ratio)) {
      renderer.setDrawingBufferSize(w, h, ratio);
      burst.invalidate();
    }
  }
  function draw(now: number) {
    frame = 0;
    const delta = last ? now-last : 0;
    if (delta && delta < (limited || narrow.matches ? 30 : 14) && lastScroll === scrollY) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const moved = lastScroll !== scrollY;
    lastScroll = scrollY;
    last = now;
    const pose = heroPose(hero);
    // A restored page already in the exit must sample that pose directly.
    if (started === undefined || pose.scatter === 1 || reduced.matches) {
      started = pose.scatter > 0 || reduced.matches ? now - 2200 : now;
    }
    const elapsed = Math.min(1, (now - started) / 2200);
    const entrance = burstAmount(.95 - .7 * elapsed);
    const scatter = reduced.matches ? 0 : Math.max(entrance, pose.scatter);
    // Time animates the object, scroll alone determines which pieces leave.
    // Slow the live source as it fragments so detached grains retain their color.
    const motion = Math.max(0, 1 - scatter / .46);
    if (!reduced.matches) {
      uniforms.clockTime.value += Math.min(delta, 64) * .00078 * motion * motion;
      uniforms.shimmer.value += Math.min(delta, 64) * .001 * motion;
    }
    uniforms.intensity.value = reduced.matches ? 0 : motion;
    slow = delta > 43 ? slow + 1 : Math.max(0, slow - 1);
    if (cap > 1 && slow > 30) {
      cap -= .5;
      slow = 0;
      size();
    }
    try {
      const active = scatter > 0;
      if(expanded!==active){
        expanded=active;
        anchor.toggleAttribute("data-burst",expanded);
        size();
      } else if (moved && !expanded && !reduced.matches) {
        placeArt();
      }
      burst.render(renderer,scene,camera,scatter,pose.gather,now / 1000,
        expanded ? poster.getBoundingClientRect() : undefined);
    } catch {
      failed = true;
    }
    canvas.toggleAttribute("data-fallback", failed);
    canvas.toggleAttribute("data-live", !failed && !lost);
    if (!failed && !lost && !reduced.matches) {
      frame = requestAnimationFrame(draw);
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    uniforms.night.value = canvas.closest(".dark") ? 1 : 0;
    if (visible && !document.hidden && !lost && !failed) frame = requestAnimationFrame(draw);
  }
  function resize() { size(); sync(); }
  function configure() {
    rails.geometry.dispose();
    dots.geometry.dispose();
    const [lines, points] = field(narrow.matches || limited);
    rails.geometry = lines!;
    dots.geometry = points!;
    uniforms.compact.value = Number(narrow.matches);
    burst.invalidate();
    resize();
  }
  function suspend(event: Event) {
    event.preventDefault();
    lost = true;
    canvas.removeAttribute("data-live");
    sync();
  }
  function restore() { lost = failed = false; burst.invalidate(); resize(); }
  const viewport = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    sync();
  });
  const bounds = new ResizeObserver(resize);
  const theme = new MutationObserver(() => { burst.invalidate(); sync(); });
  configure();
  function wake() {
    if (!frame && visible && !lost && !failed && !document.hidden) frame=requestAnimationFrame(draw);
  }
  window.addEventListener("scroll",wake,{passive:true});
  window.addEventListener("pageshow",sync);
  viewport.observe(hero);
  bounds.observe(canvas);
  bounds.observe(anchor);
  window.addEventListener("resize",resize);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  reduced.addEventListener("change", resize);
  narrow.addEventListener("change", configure);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", suspend);
  canvas.addEventListener("webglcontextrestored", restore);
  return () => {
    cancelAnimationFrame(frame);
    viewport.disconnect();
    window.removeEventListener("scroll",wake);
    window.removeEventListener("pageshow",sync);
    bounds.disconnect();
    window.removeEventListener("resize",resize);
    theme.disconnect();
    reduced.removeEventListener("change", resize);
    narrow.removeEventListener("change", configure);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", suspend);
    canvas.removeEventListener("webglcontextrestored", restore);
    for (const object of [rails, dots, mark]) {
      object.geometry.dispose();
      object.material.dispose();
    }
    anchor.removeAttribute("data-burst");
    for (const key of ["x","y","width","height"]) canvas.style.removeProperty("--art-"+key);
    burst.dispose();
    renderer.dispose();
    canvas.removeAttribute("data-live");
  };
}
