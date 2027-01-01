"use client";
import { useEffect, useRef, useState } from "react";
import { useBusiness, useAuth } from "@/app/providers";
import { apiRequest, ApiError } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";
import { RefreshCw, Target, Wallet, Landmark, Trash2 } from "lucide-react";
import { BudgetPeriod, BudgetsView } from "./BudgetsView";
import { GoalsView } from "./GoalsView";
import { DebtsView } from "./DebtsView";
import { ActivityForm, RecordForm, type Payload } from "./PlanForms";
import { usePlanLabels } from "./Primitives";
import { usePlanning } from "./usePlanning";
import type {
  BudgetSnapshot,
  DebtSnapshot,
  GoalSnapshot,
  Kind,
  Period,
  PlanRecord,
} from "./types";
import "../../../design-system/planning.css";

type Editor =
  | { mode: "create" }
  | {
      mode: "edit" | "delete" | "contribute" | "withdraw" | "payment";
      item: PlanRecord;
    }
  | { mode: "deleteEvent"; item: PlanRecord; event: { id: string } };
const createLabel = {
  budgets: "newBudget",
  goals: "newGoal",
  debts: "newDebt",
};

export function PlanningPage({ kind }: { kind: Kind }) {
  const { business } = useBusiness();
  const { user } = useAuth();
  return <Workspace key={`${user?.id}:${business.id}:${kind}`} kind={kind} />;
}
function Workspace({ kind }: { kind: Kind }) {
  const { business } = useBusiness();
  const { t } = useI18n();
  const { toast } = useToast();
  const [period, setPeriod] = useState<Period>();
  const { data, error, refreshing, reload, base } = usePlanning(business.id, kind, period);
  const l = usePlanLabels(data?.currency ?? business.currency);
  const [editor, setEditor] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  const [saveError, setSaveError] = useState("");
  const [conflict, setConflict] = useState(false);
  const open = (value: Editor) => {
    if (!data?.can_write || error || refreshing) return;
    setSaveError("");
    setConflict(false);
    setEditor(value);
  };
  const close = () => {
    if (!lock.current) setEditor(undefined);
  };
  const save = async (payload?: Payload) => {
    if (!editor || lock.current || !data?.can_write || error || refreshing || conflict) return;
    lock.current = true;
    setBusy(true);
    setSaveError("");
    const item = "item" in editor ? editor.item : undefined;
    const path = item ? `${base}/${item.id}` : base;
    try {
      if (editor.mode === "delete")
        await apiRequest(`${path}?revision=${item!.revision}`, {
          method: "DELETE",
        });
      else if (editor.mode === "deleteEvent")
        await apiRequest(
          `${path}/events/${editor.event.id}?revision=${item!.revision}`,
          { method: "DELETE" },
        );
      else if (editor.mode === "create" || editor.mode === "edit")
        await apiRequest(path, {
          method: item ? "PUT" : "POST",
          body: payload,
        });
      else
        await apiRequest(`${path}/events`, { method: "POST", body: payload });
      if (!alive.current) return;
      setEditor(undefined);
      const nextPeriod = kind === "budgets" && (editor.mode === "create" || editor.mode === "edit") && payload
        ? { start_date: String(payload.start_date), end_date: String(payload.end_date) } : undefined;
      const current = kind === "budgets" ? data as BudgetSnapshot : undefined;
      if (nextPeriod && (nextPeriod.start_date !== current?.start_date || nextPeriod.end_date !== current?.end_date)) {
        // Changing period triggers exactly one read for the newly saved record's period.
        setPeriod(nextPeriod);
      } else {
        await reload();
      }
      if (alive.current) toast(l.label("saved"), { variant: "success" });
    } catch (err) {
      if (!alive.current) return;
      const recordChanged = err instanceof ApiError && err.status === 409 &&
        (err.message.includes("Record changed") || err.message.includes("Activity identifier"));
      const overlap = err instanceof ApiError && err.status === 409 && err.message.includes("allocation already covers");
      const accessChanged = err instanceof ApiError && [401, 403, 404].includes(err.status);
      setConflict(recordChanged || accessChanged);
      setSaveError(l.label(recordChanged ? "conflict" : overlap ? "budgetOverlap" : "requestError"));
      if (
        err instanceof ApiError &&
        typeof err.message === "string" &&
        err.message &&
        !err.message.startsWith("[object")
      ) {
        // English-speaking users can see the backend's specific validation message.
        if (
          document.documentElement.lang === "en" &&
          err.status >= 400 &&
          err.status < 500 &&
          err.status !== 409
        )
          setSaveError(err.message);
      }
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  };
  const visibleData = data && (error || refreshing) ? { ...data, can_write: false } : data;
  const actions = {
    onCreate: () => open({ mode: "create" }),
    onEdit: (item: PlanRecord) => open({ mode: "edit", item }),
    onDelete: (item: PlanRecord) => open({ mode: "delete", item }),
  };
  const isBudget = kind === "budgets";
  const titleClass = { budgets: "budget-title", goals: "goals-title", debts: "debts-title" }[kind];
  const refreshLabel = l.label(refreshing && data ? "refreshing" : "retry");
  const dialogTitle = editor
    ? l.label(editor.mode === "create" ? createLabel[kind] : editor.mode)
    : "";
  return (
    <main className="plan-page">
      <header className={`plan-title ${titleClass}`}>
        <div><h1>{t(`nav.${kind}`)}</h1></div>
        {isBudget && (
          <BudgetPeriod
            data={visibleData as BudgetSnapshot | undefined}
            period={period}
            labels={l}
            onPeriod={setPeriod}
          />
        )}
        <Button
          variant="outline"
          size="icon"
          disabled={refreshing || busy}
          onClick={() => void reload()}
          aria-label={refreshLabel}
          title={refreshLabel}
        >
          <RefreshCw size={17} aria-hidden />
        </Button>
      </header>
      {error && !data ? (
        <ErrorState
          title={l.label("error")}
          retryLabel={l.label("retry")}
          onRetry={() => void reload()}
        />
      ) : !visibleData ? (
        <LoadingState label={l.label("loading")} />
      ) : (
        <>
          {error ? (
            <p role="alert" className="plan-alert">{l.label("staleSnapshot")}</p>
          ) : refreshing ? (
            <p role="status" className="plan-caption">{l.label("refreshing")}</p>
          ) : !visibleData.can_write ? (
            <p className="plan-caption">{l.label("readOnly")}</p>
          ) : null}
          {kind === "budgets" && (
            <BudgetsView
              data={visibleData as BudgetSnapshot}
              labels={l}
              {...actions}
            />
          )}
          {kind === "goals" && (
            <GoalsView
              data={visibleData as GoalSnapshot}
              labels={l}
              {...actions}
              onActivity={(item, mode) => open({ mode, item })}
              onDeleteEvent={(item, event) =>
                open({ mode: "deleteEvent", item, event })
              }
            />
          )}
          {kind === "debts" && (
            <DebtsView
              data={visibleData as DebtSnapshot}
              labels={l}
              {...actions}
              onPayment={(item) => open({ mode: "payment", item })}
              onDeleteEvent={(item, event) =>
                open({ mode: "deleteEvent", item, event })
              }
            />
          )}
          <Modal
            icon={editor?.mode === "delete" || editor?.mode === "deleteEvent" ? Trash2 : kind === "goals" ? Target : kind === "debts" ? Landmark : Wallet}
            destructive={editor?.mode === "delete" || editor?.mode === "deleteEvent"}
            open={!!editor} onClose={close} title={dialogTitle}>
            {editor && (
              <>
                {saveError && (
                  <p role="alert" className="plan-error">
                    {saveError}
                  </p>
                )}
                {conflict && (
                  <Button variant="outline" disabled={busy} onClick={() => { setEditor(undefined); setConflict(false); void reload(); }}>
                    {l.label("refreshReview")}
                  </Button>
                )}
                {editor.mode === "delete" || editor.mode === "deleteEvent" ? (
                  <>
                    <div className="dm-record"><bdi>{editor.item.name}</bdi><span>{visibleData.currency}</span></div>
                    <p className="plan-caption">
                      {l.label(
                        editor.mode === "delete"
                          ? "deleteConfirm"
                          : "deleteEventConfirm",
                      )}
                    </p>
                    <div className="plan-actions">
                      <Button
                        variant="danger"
                        disabled={busy || conflict || !visibleData.can_write || refreshing || !!error}
                        onClick={() => void save()}
                      >
                        {dialogTitle}
                      </Button>
                      <Button variant="outline" disabled={busy} onClick={close}>
                        {l.label("cancel")}
                      </Button>
                    </div>
                  </>
                ) : editor.mode === "create" || editor.mode === "edit" ? (
                  <RecordForm
                    kind={kind}
                    data={visibleData}
                    l={l}
                    item={editor.mode === "edit" ? editor.item : undefined}
                    busy={busy}
                    submitDisabled={conflict || !visibleData.can_write || refreshing || !!error}
                    onSubmit={(payload) => void save(payload)}
                    onCancel={close}
                  />
                ) : (
                  <ActivityForm
                    mode={editor.mode}
                    item={editor.item}
                    data={visibleData}
                    l={l}
                    busy={busy}
                    submitDisabled={conflict || !visibleData.can_write || refreshing || !!error}
                    onSubmit={(payload) => void save(payload)}
                    onCancel={close}
                  />
                )}
              </>
            )}
          </Modal>
        </>
      )}
    </main>
  );
}
