"use client";
import { useRef, useState } from "react";
import { useBusiness, useAuth } from "@/app/providers";
import { apiRequest, ApiError } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";
import { BudgetsView } from "./BudgetsView";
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
  const { data, error, reload, base } = usePlanning(business.id, kind, period);
  const l = usePlanLabels(data?.currency ?? business.currency);
  const [editor, setEditor] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [saveError, setSaveError] = useState("");
  const open = (value: Editor) => {
    setSaveError("");
    setEditor(value);
  };
  const close = () => {
    if (!lock.current) setEditor(undefined);
  };
  const save = async (payload?: Payload) => {
    if (!editor || lock.current) return;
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
      setEditor(undefined);
      if (
        kind === "budgets" &&
        (editor.mode === "create" || editor.mode === "edit") &&
        payload
      )
        setPeriod({
          start_date: String(payload.start_date),
          end_date: String(payload.end_date),
        });
      await reload();
      toast(l.label("saved"), { variant: "success" });
    } catch (err) {
      setSaveError(
        l.label(
          err instanceof ApiError && err.status === 409
            ? "conflict"
            : "requestError",
        ),
      );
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
      setBusy(false);
    }
  };
  const actions = {
    onCreate: () => open({ mode: "create" }),
    onEdit: (item: PlanRecord) => open({ mode: "edit", item }),
    onDelete: (item: PlanRecord) => open({ mode: "delete", item }),
  };
  const dialogTitle = editor
    ? l.label(editor.mode === "create" ? createLabel[kind] : editor.mode)
    : "";
  return (
    <main className="plan-page">
      <header className="plan-title">
        <div>
          <h1>{t(`nav.${kind}`)}</h1>
          <p>{l.label(`${kind}Desc`)}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void reload()}>
          {l.label("retry")}
        </Button>
      </header>
      {error ? (
        <ErrorState
          title={l.label("error")}
          retryLabel={l.label("retry")}
          onRetry={() => void reload()}
        />
      ) : !data ? (
        <LoadingState label={l.label("loading")} />
      ) : (
        <>
          {!data.can_write && (
            <p className="plan-caption">{l.label("readOnly")}</p>
          )}
          {kind === "budgets" && (
            <BudgetsView
              data={data as BudgetSnapshot}
              labels={l}
              onPeriod={setPeriod}
              {...actions}
            />
          )}
          {kind === "goals" && (
            <GoalsView
              data={data as GoalSnapshot}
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
              data={data as DebtSnapshot}
              labels={l}
              {...actions}
              onPayment={(item) => open({ mode: "payment", item })}
              onDeleteEvent={(item, event) =>
                open({ mode: "deleteEvent", item, event })
              }
            />
          )}
          <Modal open={!!editor} onClose={close} title={dialogTitle}>
            {editor && (
              <>
                {saveError && (
                  <p role="alert" className="plan-error">
                    {saveError}
                  </p>
                )}
                {editor.mode === "delete" || editor.mode === "deleteEvent" ? (
                  <>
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
                        disabled={busy}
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
                    data={data}
                    l={l}
                    item={editor.mode === "edit" ? editor.item : undefined}
                    busy={busy}
                    onSubmit={(payload) => void save(payload)}
                    onCancel={close}
                  />
                ) : (
                  <ActivityForm
                    mode={editor.mode}
                    data={data}
                    l={l}
                    busy={busy}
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
