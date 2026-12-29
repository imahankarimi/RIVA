"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface WebappHeaderProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}

export function WebappHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  action,
  className,
}: WebappHeaderProps) {
  return (
    <header className={cn("workspace-title", className)}>
      <div className="min-w-0">
        {eyebrow && eyebrow !== title && <small>{eyebrow}</small>}
        {title && <h1 className="font-display">
          {Icon && <Icon aria-hidden size={23} strokeWidth={1.8} />}
          {title}
        </h1>}
        {description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
