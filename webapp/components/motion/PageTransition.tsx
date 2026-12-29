"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ComponentProps } from "react";


// Keep one live scroll viewport and reset only after route commit.
export function PageTransition(props: ComponentProps<"main">) {
  const path = usePathname();
  const viewport = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const main = viewport.current!;
    main.scrollTop = 0;
  }, [path]);

  return <main ref={viewport} {...props} />;
}
