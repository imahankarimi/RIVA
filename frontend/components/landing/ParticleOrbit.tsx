import { useEffect, useRef, type RefObject } from "react";
import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, OrthographicCamera,
  Points, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from "three";
import { invoices } from "./northstar";
import { useStoryMotion } from "./useStoryMotion";
import s from "./Continuum.module.css";

// Each point keeps its two surface coordinates through the fold. Its depth
// controls both the projected size and the light scattered by the point.
const vertex = `
uniform float time, progress, pixel;
uniform vec2 aspect;
uniform vec3 cyan, blue, teal, gold;
uniform float count, emphasis;
attribute float unpaid;
attribute vec2 outline;
varying vec4 light;
const float tau = 6.2831853;
void main(){
  float u = position.x, v = position.y, seed = position.z;
  float phase = time*.38 + progress*3.;
  // Equal sectors encode invoice count, never dollar value.
  float segment = floor(u*count);
  float within = fract(u*count);
  float a = tau*(segment + .03 + within*.94)/count + phase*.24;
  float b = tau*v + phase + .82*sin(a*3.-phase);
  float ridge = sin(a*5.+phase*1.5)*.044 + sin(3.*a-2.*b)*.023 + cos(8.*a-b)*.018;
  float tube = .205 + .036*cos(4.*a+phase);
  float r = .623 + ridge + tube*cos(b);
  float depth = tube*sin(b) + .14*sin(3.*a+phase);
  vec3 shell = vec3(r*cos(a), r*sin(a),depth);
  float fold = smoothstep(2.,3.,progress);
  float bank = .23 + .13*cos(phase) + fold*1.12;
  shell.yz = mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*shell.yz;
  shell.xy *= 1.+shell.z*.21;

  // Open the torus into two spiral arms viewed just above their plane.
  float jitter = seed-.5;
  float dust = jitter*jitter*jitter;
  float rnd = fract(seed*87.23)-.5;
  float grain = fract(seed*537.11)-.5;
  float scatter = smoothstep(.28,.5,abs(jitter));
  float orbit = .018+.78*v + dust*(.04+scatter*.83) + .009*grain;
  float angle = 9.*v + unpaid*3.141593 + phase*.74 + rnd*.08 + grain*scatter*1.72;
  vec3 disc = vec3(cos(angle)*orbit, sin(angle)*orbit, rnd*(.013+scatter*.25));
  disc.yz = mat2(.36,.933,-.933,.36)*disc.yz;
  disc.xy *= 1.+disc.z*.22;
  disc.x *= 1.02;
  // The same particles align in ledger leaves, trace the assistant mark,
  // then fan out into a disc. Keep the sheet edges crisp in projection.
  float edge = tau*(v+within*.19) + phase*.24;
  float slice = segment;
  float ring = .71 + .035*cos(v*50.2655);
  vec3 leaves = vec3(ring*cos(edge), (slice-(count-1.)*.5)*1.06/(count-1.), ring*sin(edge));
  leaves.xz /= max(abs(cos(edge)),abs(sin(edge)));
  float yaw = .63+.22*sin(phase);
  leaves.xz = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*leaves.xz;
  leaves.yz = mat2(.93,.367,-.367,.93)*leaves.yz;
  float resolve = smoothstep(1.,2.,progress);
  float focus = resolve-fold;
  float contour = floor(v*8.);
  float breath = .012*sin(time*1.6-contour*.32);
  vec3 mark = vec3(outline*(.34+contour*.035+breath),0.);
  vec3 point = mix(shell*.86,leaves*.87,smoothstep(0.,1.,progress));
  point = mix(point,mark,resolve);
  point = mix(point,disc*.99,fold);
  // In the final view payments due inwards and outwards travel in opposite directions.
  float pulse = pow(.5+.5*cos(tau*(v + (unpaid*2.-1.)*time*.26)),8.);
  float brightness = clamp(.56+point.z*.82 + .19*cos(b),.18,1.);
  float tone = mix(point.y*.67+.5,v,fold);
  vec3 mint = mix(cyan,teal,.44)*vec3(1.6,1.48,1.05);
  vec3 violet = blue*vec3(1.88,.88,1.);
  vec3 color = mix(violet,mint,smoothstep(.08,.92,tone));
  color = mix(color, gold*vec3(1.3,.86,.54), unpaid);
  color += .24*pow(brightness,4.) + fold*.42*(1.-v);
  light = vec4(color,mix(brightness*.74,.17+grain*.22+pow(seed,9.)*.2,fold));
  light.a *= mix(1.,mix(.72,1.52,unpaid)*(1.+pulse*.9),fold);
  light.a *= 1. - .94*max(0.,emphasis*(1.-2.*unpaid));
  vec3 edgeColor = mix(blue,cyan,smoothstep(-.4,.15,point.x));
  edgeColor = mix(edgeColor,gold,smoothstep(.04,.44,point.x));
  light = mix(light,vec4(edgeColor,.085*(1.-v)),focus);
  gl_Position = vec4(point.xy*aspect,0.,1.);
  gl_PointSize = pixel*(1.-.53*focus)*mix(.56+brightness*.78+seed*.34,.48+abs(rnd)*.84+pow(seed,16.)*1.38,fold);
}`;
const fragment = `
varying vec4 light;
void main(){
  float radius = length(gl_PointCoord-.5)*2.;
  float core = 1.-smoothstep(.17,.46,radius);
  gl_FragColor = vec4(light.rgb,light.a*(core+.19*(1.-smoothstep(.12,1.,radius))));
}`;

export function ParticleOrbit({step,highlight,mark}:{step:number;highlight:number|null;mark:RefObject<SVGSVGElement>}){
  const target=useRef(step);
  const emphasis=useRef(0);
  useEffect(()=>{
    target.current=step;
    emphasis.current=highlight===null?0:highlight===0?-1:1;
    refresh.current();
  },[step,highlight]);
  const refresh=useRef<()=>void>(()=>{});
  const ref=useRef<HTMLCanvasElement>(null);
  const motion=useStoryMotion();
  useEffect(()=>{
    const canvas=ref.current!;

    const style=getComputedStyle(canvas);
    const color=(token:string)=>new Vector3().fromArray(style.getPropertyValue("--c-brand-"+token).trim().split(/\s+/).map(Number)).divideScalar(255);
    const geometry=new BufferGeometry();
    const compact=innerWidth<700;
    const rows=compact?56:82, cols=compact?168:248;
    const status=new Float32Array(rows*cols);
    // Sample the product SVG once. Each column keeps its contour point through the morph.
    const path=mark.current!.querySelector("path")!;
    const length=path.getTotalLength();
    const curve=Array.from({length:cols},(_,i)=>path.getPointAtLength(length*i/cols));
    const outline=new Float32Array(rows*cols*2);
    const points=new Float32Array(rows*cols*3);
    let seed=17;
    for(let i=0;i<rows*cols;i++){
      const point=curve[i%cols]!;
      outline[i*2]=(point.x-12)/12;
      outline[i*2+1]=(12-point.y)/12;
      points[i*3]=(i%cols)/cols;
      status[i]=Number(invoices[Math.floor((i%cols)*invoices.length/cols)]!.open);
      points[i*3+1]=Math.floor(i/cols)/rows;
      seed=(seed*16807)%2147483647;
      points[i*3+2]=seed/2147483647;
    }
    geometry.setAttribute("outline",new Float32BufferAttribute(outline,2));
    geometry.setAttribute("position",new Float32BufferAttribute(points,3));
    geometry.setAttribute("unpaid",new Float32BufferAttribute(status,1));
    const uniforms={
      count:{value:invoices.length},gold:{value:color("luminous-gold")},emphasis:{value:0},
      aspect:{value:new Vector2()},pixel:{value:1},progress:{value:0},time:{value:0},
      teal:{value:color("electric-teal")},blue:{value:color("electric-blue")},cyan:{value:color("bright-cyan")},
    };
    const material=new ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthWrite:false,depthTest:false,blending:AdditiveBlending});
    const scene=new Scene(), camera=new OrthographicCamera();
    const cloud=new Points(geometry,material);
    cloud.frustumCulled=false;
    scene.add(cloud);
    let renderer:WebGLRenderer|undefined;
    let visible=false, frame=0, last=0, progress=0;
    function measure(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!renderer||!w||!h)return;
      const dpr=Math.min(2,devicePixelRatio,1600/Math.max(w,h));
      renderer.setSize(w*dpr,h*dpr,false);
      const size=Math.min(w,h);
      uniforms.aspect.value.set(size/w,size/h);
      uniforms.pixel.value=Math.max(3.8,size/(compact?64:94))*dpr;
      update();
    }
    function render(now:number){
      frame=0;
      if(!visible||!renderer||document.hidden)return;
      if(!motion || now-last>=32 || progress!==target.current){
        if(motion)uniforms.time.value+=Math.min(.06,(now-last)*.001);
        const fraction=1-Math.exp(-Math.min(64,now-last)/165);
        progress+= (target.current-progress)*fraction;
        if(!motion || Math.abs(progress-target.current)<.002)progress=target.current;
        last=now;
        uniforms.progress.value=progress;
        const delta=emphasis.current-uniforms.emphasis.value;
        uniforms.emphasis.value+=motion ? delta*fraction : delta;
        renderer.render(scene,camera);
      }
      if(motion)queue();
    }
    function queue(){
      if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(render);
    }
    function update(){
      if(!visible)return;
      queue();
    }
    refresh.current=queue;
    const size=new ResizeObserver(measure);
    const observer=new IntersectionObserver(([entry])=>{
      visible=!!entry?.isIntersecting;
      if(visible&&!renderer){
        const context=canvas.getContext("webgl2",{alpha:true,antialias:false});
        if(!context){canvas.dataset.fallback="";return}
        renderer=new WebGLRenderer({canvas,context,alpha:true});
        measure();
      }
      update();
    });
    observer.observe(canvas);
    size.observe(canvas);

    document.addEventListener("visibilitychange",update);
    return ()=>{
      refresh.current=()=>{};
      observer.disconnect();
      size.disconnect();

      document.removeEventListener("visibilitychange",update);
      cancelAnimationFrame(frame);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
    };
  },[motion,mark]);
  return <canvas ref={ref} aria-hidden className={s.orbit}/>;
}
