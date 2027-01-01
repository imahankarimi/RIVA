import { useEffect, useRef } from "react";
import { useStoryMotion } from "./useStoryMotion";
import s from "./Continuum.module.css";

type Mode = "river" | "horizon";

// Project a bundle of cubic filaments with a common moving focal point.
// Both ends taper before the boundary of their section.
function draw(canvas: HTMLCanvasElement,mode: Mode,p: number,palette: string[]){
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  const w=canvas.width,h=canvas.height,wide=mode==="horizon";
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  ctx.translate(w*(wide?.58:.52),h*(wide?.76:.51));
  const count=w<800?44:72;
  for(let i=0;i<count;i++){
    const u=i/count-.5;
    const wave=Math.sin(i*123.456);
    const crest=(p-.5)*.32+u*.06;
    ctx.beginPath();
    ctx.moveTo(-w*.8,h*(wide?.14+u*.22:-.27+u*.23));
    ctx.bezierCurveTo(-w*.48,h*(.26+u*.32),-w*.15,h*(crest-.11+u*.08),0,h*crest);
    ctx.bezierCurveTo(w*.18,h*(crest+.12+u*.08),w*.27,h*(-.24+u*.48),w*.8,h*(wide?.08+u*.19:-.45+u*.55));
    ctx.strokeStyle=palette[i%11===0?3:i%3]!;
    ctx.globalAlpha=.14+.095*wave;
    ctx.lineWidth=(1.25+wave*.55)*Math.min(w,h)/920;
    ctx.stroke();
  }
  ctx.restore();
}

export function LightField({mode}:{mode:Mode}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const motion = useStoryMotion();
  useEffect(()=>{
    const canvas=ref.current!;
    const track=canvas.closest("section")!;
    const css=getComputedStyle(canvas);
    const palette=["electric-teal","bright-cyan","electric-blue","warm-ivory"]
      .map(token=>"rgb("+css.getPropertyValue("--c-brand-"+token)+")");
    let frame=0, visible=false;
    const paint=()=>{
      frame=0;
      const rect=track.getBoundingClientRect();
      const p=(innerHeight-rect.top)/(rect.height+innerHeight);
      draw(canvas,mode,motion ? Math.max(0,Math.min(1,p)) : .28,palette);
    };
    const queue=()=>{if(visible && !frame)frame=requestAnimationFrame(paint)};
    const resize=new ResizeObserver(()=>{
      const ratio=Math.min(1.6,1680/Math.max(1,canvas.clientWidth,canvas.clientHeight));
      canvas.width=canvas.clientWidth*ratio;
      canvas.height=canvas.clientHeight*ratio;
      queue();
    });
    const observer=new IntersectionObserver(([entry])=>{
      visible=Boolean(entry?.isIntersecting);
      queue();
    },{rootMargin:"160px"});
    observer.observe(canvas);
    resize.observe(canvas);
    if(motion) window.addEventListener("scroll",queue,{passive:true});
    return ()=>{
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll",queue);
      cancelAnimationFrame(frame);
    };
  },[motion,mode]);
  return <canvas className={s.field} aria-hidden ref={ref}/>;
}
