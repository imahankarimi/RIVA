import gsap from "gsap";

export function animatePayment(root: HTMLElement) {
  const sector = root.querySelector("[data-deposit]")!;
  gsap.from(sector, {
    x:26, y:-48, opacity:0, ease:"power2.out",
    scrollTrigger:{trigger:sector.parentElement, start:"top 92%",end:"top 38%",scrub:true}
  });

  // RTL mirrors the transfer itself. Keep the financial year chronological.
  const transfer = root.querySelector("[data-transfer]")!;
  gsap.from(transfer, {
    clipPath:"inset(0 100% 0 0)", ease:"none",
    scrollTrigger:{trigger:transfer,start:"top 94%",end:"top 63%",scrub:true}
  });

  // Close the separation at the start without changing either band's thickness.
  const report = root.querySelector("[data-trends]")!;
  gsap.from(report.querySelectorAll("[data-stream]"), {
    attr:{transform:(i:number)=> {
      const sign = i===0 ? 1 : -1;
      return `matrix(1 ${sign*0.022} 0 1 0 ${sign*0.5})`;
    }},
    ease:"power1.out",
    scrollTrigger:{trigger:report,start:"top 96%",end:"top 48%",scrub:true}
  });
}
