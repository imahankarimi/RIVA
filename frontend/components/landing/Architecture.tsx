import { useEffect, useRef } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet, Scale } from "lucide-react";
import { StatCard } from "../dashboard/StatCard";
import { ExpenseCategoryChart } from "../reports/ExpenseCategoryChart";
import { Card, CardTitle } from "../ui/Card";
import { useI18n } from "@/lib/i18n";
import { books as b, costs, usd } from "./northstar";
import { architecture, ease } from "./architectureGL";
import s from "./Architecture.module.css";

export function Architecture(){
 const {locale,t}=useI18n();
 const fa=locale==="fa";
 const root=useRef<HTMLElement>(null);
 const titles=fa?["هر عدد جایی دارد.","همه‌چیز به هم پیوسته است.","کسب‌وکارتان را یکجا ببینید.","یک کسب‌وکار. یک تصویر کامل."]:
 ["Every Number Has Its Place.","Everything Is Connected.","See Your Business as a Whole.","One Business. One Complete Picture."];
 const labels=fa?["درآمد","هزینه‌ها","سود","موجودی نقد پایان ماه"]:["Revenue","Expenses","Profit","Closing cash"];
 const legend=fa?"درآمد · هزینه‌ها · جریان نقدی · وضعیت مالی":"Revenue   /   Expenses   /   Cash flow   /   Financial position";
 const rows=[
   [[...labels.slice(0,3)],[b.revenue,b.expenses,b.profit]],
   [fa?["دریافت‌ها","پرداخت‌ها","موجودی نقد پایان ماه"]:["Receipts","Payments","Closing cash"],[b.receipts,b.payments,b.closing]],
   [fa?["وجه نقد","دریافتنی‌ها","پرداختنی‌ها"]:["Cash","Receivables","Payables"],[b.closing,b.receivable,b.payable]]
 ] as const;
 const notes=fa?[
 "سود برابر با درآمد پس از کسر هزینه‌هاست.",
 "موجودی اول ماه ۱۸٬۴۰۰ دلار بود. دریافت‌ها شامل ۶٬۰۰۰ دلار از ماه قبل است.",
 "هنوز ۱۵٬۰۰۰ دلار از فاکتورها وصول نشده و ۱٬۵۰۰ دلار به پیمانکار بدهکارید."
 ]:[
 "Revenue less expenses gives April’s profit.",
 "Cash began at $18,400. Receipts include $6,000 collected from earlier invoices.",
 "Customers still owe $15,000. Of April’s contractor costs, $1,500 remains unpaid."
 ];
 useEffect(()=>{
   const section=root.current!,canvas=section.querySelector("canvas")!;
   const stage=section.firstElementChild as HTMLElement;
   const layers=section.querySelectorAll<HTMLElement>("[data-range]");
   const reduce=matchMedia("(prefers-reduced-motion: reduce)");
   let stillRendered=false;
   let scene:ReturnType<typeof architecture>,raf=0,unavailable=false;
   function sample(){
     raf=0;
     const rect=section.getBoundingClientRect();
     if(rect.top>innerHeight*1.5||rect.bottom<0)return;
     if(!scene && !unavailable){
       scene=architecture(canvas);
       unavailable=!scene;
     }
     section.toggleAttribute("data-flat",unavailable);
     if(!scene||section.hasAttribute("data-flat"))return;
     const p=Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-stage.clientHeight)));
     if(reduce.matches || (innerWidth>=960 && innerHeight<=570)){
       if(!stillRendered)scene.draw(.83);
       stillRendered=true;
       return;
     }
     if(getComputedStyle(stage).position!=="sticky"){
       scene.draw(.08+.78*ease(0,1,-rect.top/Math.max(1,rect.height-innerHeight)));
       return;
     }
     layers.forEach(el=>{
       const [a,b,c,d]=el.dataset.range!.split(" ").map(Number) as [number,number,number,number];
       const enter=ease(a,b,p),exit=ease(c,d,p);
       el.style.opacity=String(enter-exit);
       el.style.transform="translateY("+((1-enter-exit)*18)+"px)";
     });
     if(p<.91)scene.draw(p);
   }
   function schedule(){if(!raf)raf=requestAnimationFrame(sample);}
   function layout(){
     schedule();
     stillRendered=false;
   }
   const resize=new ResizeObserver(layout);
   resize.observe(stage);
   resize.observe(document.body);
   window.addEventListener("scroll",schedule);
   reduce.addEventListener("change",layout);
   function lost(event:Event){event.preventDefault();unavailable=true;section.setAttribute("data-flat","");}
   function restore(){unavailable=false;scene=undefined;layout();}
   canvas.addEventListener("webglcontextlost",lost);
   canvas.addEventListener("webglcontextrestored",restore);
   schedule();
   return ()=>{
     resize.disconnect();
     window.removeEventListener("scroll",schedule);
     reduce.removeEventListener("change",layout);
     canvas.removeEventListener("webglcontextlost",lost);
     canvas.removeEventListener("webglcontextrestored",restore);
     cancelAnimationFrame(raf);
     scene?.destroy();
   };
 },[locale]);
 return <section id="architecture" ref={root} className={s.track} aria-label={titles[2]}>
  <div className={s.stage}>
   <small>{fa?"۰۵  /  معماری مالی":"05   /   Financial architecture"}</small>
   {titles.map((title,i)=><h2 key={i} data-range={["-1 0 .18 .23",".23 .28 .66 .71",".71 .75 .85 .89",".89 .94 1 2"][i]}>{title}</h2>)}
   <div className={s.model} data-range="-.04 .06 .845 .91"><canvas aria-hidden /></div>
   <div className={s.legend} data-range=".08 .15 .2 .245">{legend}</div>
   {rows.map(([names,values],i)=><div className={s.readout} key={i} data-range={[".255 .31 .39 .43",".43 .47 .535 .57",".57 .6 .675 .71"][i]}>
    <dl>{names.map((name,j)=><div key={name}><dt>{name}</dt><dd dir="ltr">{usd(values[j]!)}</dd></div>)}</dl>
    <p>{notes[i]}</p>
   </div>)}
   <div className={s.legend} data-range=".72 .77 .85 .89">{legend}</div>
   <div className={s.product} data-range=".89 .95 1 2">
    <div className={s.cards}>{[ArrowDownLeft,ArrowUpRight,Scale,Wallet].map((Icon,i)=>
     <StatCard key={i} icon={Icon} label={labels[i]!} value={[b.revenue,b.expenses,b.profit,b.closing][i]!} format={usd}/>)}</div>
    <Card className="p-4"><CardTitle>{t("overview.expenseBreakdown")}</CardTitle>
     <ExpenseCategoryChart currency="USD" categories={costs.map(row=>({category:row[fa?1:0],amount:row[2]}))}/>
    </Card>
   </div>
   <footer>{fa?"نمونهٔ فرضی · استودیو نورث‌استار · آوریل ۲۰۲۶":"Northstar Studio  ·  April 2026  ·  Fictional example"}</footer>
  </div>
 </section>;
}
