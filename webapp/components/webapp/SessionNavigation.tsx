"use client";
import { createContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { TRANSACTIONS_CHANGED_EVENT } from "@/components/transactions/AddIncomeContext";

export const Drawer = createContext({open:false, toggle:() => {}});
type LastRead = {owner:string; rows:unknown[]; at:number};
export const LedgerReads = createContext<Map<unknown,LastRead> | null>(null);

// Mounted inside SessionKeyed. A workspace change disposes both the drawer and reads.
export function SessionNavigation({children}:{children:ReactNode}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [reads] = useState(() => new Map<unknown,LastRead>());
  useEffect(() => {
    const clear = () => reads.clear();
    window.addEventListener(TRANSACTIONS_CHANGED_EVENT,clear);
    return () => window.removeEventListener(TRANSACTIONS_CHANGED_EVENT,clear);
  },[reads]);
  useEffect(() => {
    const close = () => setOpen(false);
    close();
    const desktop = matchMedia("(min-width:768px)");
    desktop.addEventListener("change",close);
    return () => desktop.removeEventListener("change",close);
  },[path]);
  useEffect(() => {
    if (!open) return;
    const escape = (e:KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) setOpen(false); };
    document.addEventListener("keydown",escape);
    return () => document.removeEventListener("keydown",escape);
  },[open]);
  return <LedgerReads.Provider value={reads}>
    <Drawer.Provider value={{open,toggle:() => setOpen(v => !v)}}>{children}</Drawer.Provider>
  </LedgerReads.Provider>;
}
