"use client";

import { X, type LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DesktopLayer } from "./DesktopLayer";

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClassName = "max-w-lg",
  icon: Icon,
  destructive,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClassName?: string;
  icon?: LucideIcon;
  destructive?: boolean;
}) {
  const { t } = useI18n();
  return (
    <DesktopLayer
      open={open}
      title={title}
      onClose={onClose}
      className={"desktop-modal " + maxWidthClassName}
    >
      <div className="dm-heading" data-danger={destructive}>
        {Icon && (
          <span>
            <Icon size={20} aria-hidden />
          </span>
        )}
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label={t("common.close")}>
          <X size={18} />
        </button>
      </div>
      <div className="dm-content">{children}</div>
    </DesktopLayer>
  );
}
