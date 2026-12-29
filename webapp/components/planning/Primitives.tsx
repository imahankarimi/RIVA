"use client";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import type { Money } from "./types";

export function usePlanLabels(currency: BackendCurrency) {
  const { t, locale } = useI18n();
  const label = (key: string) => t(`planning.${key}`);
  const money = (value: Money) => formatCurrency(value, currency, locale);
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(value.length === 10 ? `${value}T00:00:00Z` : value));
  const percent = (value: string) =>
    new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", {
      maximumFractionDigits: 1,
      style: "percent",
    }).format(Number(value) / 100);
  return { label, money, date, percent };
}
export type Labels = ReturnType<typeof usePlanLabels>;
export const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function Metric({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="plan-metric">
      <span>{label}</span>
      <strong className={danger ? "plan-negative" : ""}>{value}</strong>
    </div>
  );
}
export function Actions({
  labels,
  onEdit,
  onDelete,
}: {
  labels: Labels;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="plan-actions">
      <Button variant="outline" onClick={onEdit}>
        <Pencil size={15} />
        {labels.label("edit")}
      </Button>
      <Button variant="destructive" onClick={onDelete}>
        <Trash2 size={15} />
        {labels.label("delete")}
      </Button>
    </div>
  );
}
export function AddAction({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <Button onClick={onClick}>
      <Plus size={18} />
      {label}
    </Button>
  );
}
export function EmptyPlan({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="plan-empty">
      <div className="plan-empty-mark" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <h2>{title}</h2>
      <p>{body}</p>
      {action}
    </section>
  );
}
export function ProgressLine({
  value,
  danger,
}: {
  value: string;
  danger?: boolean;
}) {
  return (
    <div
      className={`plan-progress ${danger ? "plan-progress-danger" : ""}`}
      aria-hidden="true"
    >
      <i style={{ width: `${clamp(Number(value))}%` }} />
    </div>
  );
}
