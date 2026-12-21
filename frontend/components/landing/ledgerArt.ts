import { share } from "./payment";

type Point = [number, number];
type Paint = string | CanvasGradient;

const turn = Math.PI * 2;
const start = .12;
const end = start + share * turn;

// Project each sector independently. The green arc and its complement
// use the exact monetary ratio even on displays with fewer subdivisions.
export function ledgerArt(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  // Rasterize once at the display resolution. Only the collected portion
  // moves, so scrolling needs two image composites, not 170 shaded solids.
  const fixed = document.createElement("canvas");
  const collection = document.createElement("canvas");
  const center = (start+end)/2;
  let progress = 0;
  let scale = 1;
  let dark = false;
  let steel = "", silver = "", paper = "", ink = "", moss = "", mint = "", navy = "";

  function draw(position: number) {
    progress = position;
    if (!ctx || !scale) return;
    const distance = 74*position*scale;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(fixed,0,0);
    ctx.drawImage(collection, Math.cos(center)*distance, Math.sin(center)*distance*.77-24*position*scale);
  }

  function renderLayer(layer:HTMLCanvasElement, isCollection:boolean) {
    layer.width=canvas.width;
    layer.height=canvas.height;
    const context=layer.getContext("2d");
    if (!context || !scale) return;
    const c=context;
    c.scale(scale,scale);
    const polygon = (points:Point[], fill:Paint, stroke?:string) => {
      c.beginPath();
      for (const [x,y] of points) c.lineTo(x,y);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      if (stroke) {
        c.lineWidth=.65;
        c.strokeStyle=stroke;
        c.stroke();
      }
    };
    const finish = (x:number,y:number,u:number,v:number,colors:string[]) => {
      const g = c.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    };
    const metal = finish(85,75,546,400,[steel,paper,silver,steel,paper,silver,steel,paper]);
    const edge = finish(60,0,562,0,[navy,steel,ink,steel,silver,navy,steel,ink]);
    const receipt = finish(354,447,561,250,[moss,mint,moss,mint]);
    const lift = 14;
    const point = (angle:number, r:number, depth:number, paid=false):Point => [
      310+Math.cos(angle)*r + (paid ? Math.cos(center)*lift : 0),
      240+Math.sin(angle)*r*.77+depth+(paid ? Math.sin(center)*lift*.77 : 0)
    ];
    if (!isCollection) {
      c.save();
      c.translate(309,430);
      c.scale(1,.38);
      const shadow = c.createRadialGradient(0,0,15,0,0,286);
      shadow.addColorStop(0,ink);
      shadow.addColorStop(1,"transparent");
      c.globalAlpha=dark ? .96 : .32;
      c.fillStyle=shadow;
      c.fillRect(-290,-290,580,580);
      c.restore();

      // One graduated revolution represents the entire balance.
      c.strokeStyle=steel;
      for(let i=0;i<100;i++){
        const angle=start+turn*i/100;
        c.beginPath();
        c.moveTo(...point(angle,277,-4));
        c.lineTo(...point(angle,i%5 ? 282 : 291,-4));
        c.lineWidth=i%5 ? .68 : 1.5;
        c.stroke();
      }
    }
    const count = canvas.clientWidth < 460 ? 100 : 172;
    const arc = (a:number,b:number,n:number,paid:boolean) =>
      Array.from({length:n},(_,i)=>({
        a:a+(b-a)*i/n, b:a+(b-a)*(i+.94)/n, paid
      }));
    const sectors = [
      ...arc(start,end,Math.round(count*share),true),
      ...arc(end,start+turn,Math.round(count*(1-share)),false)
    ].sort((a,b)=>Math.sin(a.a)-Math.sin(b.a));

    for(const {a,b,paid} of sectors) {
      if (paid !== isCollection) continue;
      const r=258, inner=153;
      const front=Math.sin(a)>0;
      const top = paid ? -6 : 0;
      const foot = top+80;
      const p=(angle:number,radius:number,z=top)=>point(angle,radius,z,paid);
      const side = paid ? finish(...p(a,r),...p(a,r,foot),[moss,navy,moss]) : edge;
      const wall = front ? r : inner;
      polygon([p(a,inner),p(a,r),p(a,r,foot),p(a,inner,foot)],paid ? moss : navy,ink);
      polygon([p(b,inner),p(b,r),p(b,r,foot),p(b,inner,foot)],paid ? moss : navy,ink);
      polygon([p(a,wall),p(b,wall),p(b,wall,foot),p(a,wall,foot)],side,ink);
      polygon([p(a,inner),p(b,inner),p(b,r),p(a,r)],paid ? receipt : metal,paid ? moss : steel);
      c.beginPath();
      c.moveTo(...p(a,inner+1));
      c.lineTo(...p(a,r));
      c.lineTo(...p(b,r));
      c.strokeStyle=paid ? mint : paper;
      c.lineWidth=.8;
      c.stroke();
    }


  }

  function resize() {
    dark = document.documentElement.classList.contains("dark");
    const styles = getComputedStyle(canvas);
    const color=(key:string)=>"rgb("+styles.getPropertyValue("--c-"+key)+")";
    steel=color("signal-400");
    silver=color(dark ? "fin-neutral" : "signal-300");
    ink=color(dark ? "paper" : "signal-900");
    navy=color(dark ? "signal-50" : "signal-600");
    paper=color(dark ? "ink" : "paper");
    moss=color("fin-positive-fill");
    mint=color(dark ? "fin-positive" : "fin-positive-surface");
    scale=Math.min(2,devicePixelRatio)*canvas.clientWidth/660;
    canvas.width=Math.round(660*scale);
    canvas.height=Math.round(570*scale);
    renderLayer(fixed,false);
    renderLayer(collection,true);
    draw(progress);
  }
  const size=new ResizeObserver(resize);
  size.observe(canvas);
  const theme=new MutationObserver(()=>{
    if(dark!==document.documentElement.classList.contains("dark")) resize();
  });
  theme.observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
  resize();
  return {draw,destroy(){size.disconnect();theme.disconnect();}};
}
