import gsap from "gsap";
import { DURATION, STAGGER_SECONDS } from "@/lib/motion/tokens";

export function animatePayment(root: HTMLElement) {
  const exchange=root.querySelector("#intelligence")!;
  const rtl=()=>root.dir==="rtl"?-1:1;
  const narrow=()=>window.innerWidth<=720;
  const entrance=(trigger:Element)=>({
    trigger,start:"top 96%",end:"top 36%",scrub:true,invalidateOnRefresh:true,
  });
  gsap.from(exchange.querySelectorAll("[data-paper],[data-account]"),{
    xPercent:i=>(i?1:-1)*rtl()*(narrow()?24:66),
    rotation:i=>(i?-1:1)*rtl()*18,rotationX:34,yPercent:24,scale:.72,
    stagger:.15,ease:"power2.out",scrollTrigger:entrance(exchange)
  });
  const chart=root.querySelector("[data-reports]")!;
  // Finish the series even if the visitor stops scrolling midway through.
  gsap.from(chart.querySelectorAll("[data-column]"),{
    transformOrigin:"bottom",scaleY:.015,duration:DURATION.chart,stagger:STAGGER_SECONDS,ease:"power3.out",
    scrollTrigger:{trigger:chart,start:"top 92%",once:true}
  });
  const ledger=root.querySelector<HTMLElement>("[data-scale]")!;
  gsap.set(ledger,{
    "--instrument-play":"running",
    scrollTrigger:{trigger:ledger,start:"top 72%",once:true}
  });
  gsap.from(ledger,{
    rotationX:52,scale:.58,yPercent:12,ease:"power2.out",scrollTrigger:entrance(ledger)
  });
}
