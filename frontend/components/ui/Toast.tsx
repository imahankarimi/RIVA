"use client";
import * as React from "react";
import { useI18n } from "@/lib/i18n";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, X, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { SPRING_SOFT } from "@/lib/motion/tokens";

type ToastVariant = "default" | "success" | "error" | "warning";

interface Toast {
  id: string;
  message: string;
  variant: ToastVariant;
  duration?: number;
}

type Notice = Toast & {time:number; read:boolean; scope:string}
interface ToastContextValue {
  notices: Notice[];
  clear:()=>void;
  readAll:()=>void;
  record:(message:string,variant:ToastVariant)=>void;
  toast: (message: string, opts?: { variant?: ToastVariant; duration?: number }) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children,scope }: { children: React.ReactNode; scope:string }) {
 const [history,setHistory]=React.useState<Notice[]>([])
 React.useEffect(()=>setHistory([]),[scope])
 const record=React.useCallback((message:string,variant:ToastVariant)=>{
 const notice={message,variant,scope,id:Math.random().toString(36),time:Date.now(),read:false}
 setHistory(h=>[notice,...h].slice(0,30))
 },[scope])
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = React.useCallback(
    (message: string, opts?: { variant?: ToastVariant; duration?: number }) => {
      const id = Math.random().toString(36).slice(2, 10);
      const toast: Toast = {
        id,
        message,
        variant: opts?.variant ?? "default",
        duration: opts?.duration ?? 4000,
      };
      record(message,toast.variant);setToasts((prev) => [...prev, toast]);
      setTimeout(() => dismiss(id), toast.duration);
    },
    [dismiss,record]
  );

  return (
    <ToastContext.Provider value={{ toast: addToast, dismiss,record,notices:history.filter(n=>n.scope===scope),clear:()=>setHistory([]),readAll:()=>setHistory(h=>h.map(n=>({...n,read:true}))) }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

const iconMap: Record<ToastVariant, React.ReactNode> = {
  default: <Info size={16} className="text-signal-500" />,
  success: <CheckCircle2 size={16} className="text-moss-700" />,
  error: <AlertCircle size={16} className="text-rose-700" />,
  warning: <AlertCircle size={16} className="text-amber-700" />,
};

const bgMap: Record<ToastVariant, string> = {
  default: "bg-signal-50 border-signal-100",
  success: "bg-moss-100 border-moss-100",
  error: "bg-rose-100 border-rose-100",
  warning: "bg-amber-100 border-amber-100",
};

const textMap: Record<ToastVariant, string> = {
  default: "text-signal-700",
  success: "text-moss-700",
  error: "text-rose-700",
  warning: "text-amber-700",
};

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  const { t: translate } = useI18n();
  const reduced = useReducedMotion();
  return (
    <div className="pointer-events-none fixed bottom-24 lg:bottom-4 end-4 max-w-[calc(100vw-2rem)] z-[9999] flex flex-col items-end gap-2" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduced}
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={reduced ? {duration:0}:SPRING_SOFT}
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 shadow-raised max-w-sm",
              bgMap[t.variant]
            )}
          >
            <span className="mt-0.5 shrink-0">{iconMap[t.variant]}</span>
            <span className={cn("min-w-0 flex-1 break-words text-[13px] leading-snug", textMap[t.variant])}>{t.message}</span>
            <button
              onClick={() => onDismiss(t.id)}
              className={cn("grid size-11 shrink-0 -my-3 -me-2 place-items-center rounded transition-colors hover:bg-black/5", textMap[t.variant])}
              aria-label={translate("common.close")}
            >
              <X size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
