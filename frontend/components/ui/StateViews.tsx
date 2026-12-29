"use client";

import { PendingSignal } from "../../../design-system/FinancialLoading";
import { motion } from "framer-motion";
import { Inbox, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { fadeUp } from "@/lib/motion/tokens";

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="riva-state flex flex-col items-center justify-center gap-3 py-16 text-center">
      <PendingSignal label={label} />
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="riva-state flex flex-col items-center justify-center gap-3 py-16 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surfaceMuted text-ink-faint">
        <Inbox size={20} strokeWidth={1.8} />
      </span>
      <div>
        <p className="text-[13.5px] font-medium text-ink">{title}</p>
        {body && <p className="mt-1 max-w-xs text-[12.5px] text-ink-faint">{body}</p>}
      </div>
    </motion.div>
  );
}

export function ErrorState({ title, body, onRetry, retryLabel }: { title: string; body?: string; onRetry?: () => void; retryLabel: string }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="riva-state flex flex-col items-center justify-center gap-3 py-16 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
        <AlertTriangle size={20} strokeWidth={1.8} />
      </span>
      <div>
        <p className="text-[13.5px] font-medium text-ink">{title}</p>
        {body && <p className="mt-1 max-w-xs text-[12.5px] text-ink-faint">{body}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="gap-1.5">
          <RefreshCw size={13} />
          {retryLabel}
        </Button>
      )}
    </motion.div>
  );
}
