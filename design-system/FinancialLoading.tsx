type View = "dashboard" | "accounts" | "reports" | "ledger";

export function PendingSignal({ label }: { label: string }) {
  return (
    <span className="riva-pending" role="status">
      <svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true">
        <path
          d="M2 8v2M7 5v8M12 2v14M17 5v8M22 8v2"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {label}
    </span>
  );
}

function Rows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div className="rl-row" key={i}>
      <i />
      <div>
        <i style={{ width: [62, 45, 54][i % 3] + "%" }} />
        <i />
      </div>
      <i />
    </div>
  ));
}

function Summary({ labels }: { labels: string[] }) {
  return (
    <div className="rl-summary">
      {labels.map((label) => (
        <div key={label}>
          <span>{label}</span>
          <i />
        </div>
      ))}
    </div>
  );
}

function WalletPreview() {
  return (
    <div className="rl-wallet">
      <i />
      <i />
      <i />
    </div>
  );
}

export function FinancialLoading({
  view,
  t,
}: {
  view: View;
  t: (key: string) => string;
}) {
  return (
    <div className="riva-finance-loading" data-view={view}>
      <PendingSignal label={t("common.loading")} />
      <div aria-hidden="true">
        {view === "dashboard" && (
          <>
            <Summary
              labels={["balance", "revenue", "expenses", "cashFlow"].map(
                (key) => t("overview." + key),
              )}
            />
            <div className="rl-pair">
              <div>
                <span>{t("overview.cashFlowTrend")}</span>
                <div className="rl-plot" />
              </div>
              <div>
                <span>{t("overview.financialHealth")}</span>
                <div className="rl-health">
                  <svg viewBox="0 0 120 100">
                    <path
                      d="M18 82A50 50 0 1 1 102 82"
                      strokeWidth="7"
                      strokeDasharray="1 3"
                    />
                    <path
                      d="M26 77A40 40 0 1 1 94 77"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div>
                    <Rows count={4} />
                  </div>
                </div>
              </div>
            </div>
            <div className="rl-grid">
              <div>
                <span>{t("accounts.title")}</span>
                <div className="rl-balance-dial"><i /><i /></div>
              </div>
              <div>
                <span>{t("overview.moneyMovement")}</span>
                <div className="rl-plot" />
              </div>
              <div>
                <span>{t("overview.expenseBreakdown")}</span>
                <Rows count={4} />
              </div>
            </div>
            <div className="rl-list">
              <span>{t("overview.recentTransactions")}</span>
              <Rows count={4} />
            </div>
          </>
        )}
        {view === "accounts" && (
          <>
            <Summary
              labels={["totalBalance", "netPosition", "linkedCount"].map(
                (key) => t("accounts." + key),
              )}
            />
            <div className="rl-tabs">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="rl-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <WalletPreview key={i} />
              ))}
            </div>
          </>
        )}
        {view === "reports" && (
          <>
            <div className="rl-tabs">
              <i />
              <i />
              <i />
            </div>
            <div className="rl-list">
              <span>{t("analytics.financialActivity")}</span>
              <div className="rl-calendar" />
            </div>
            <div className="rl-pair">
              <div>
                <span>{t("analytics.spendingByCategory")}</span>
                <div className="rl-ring" />
              </div>
              <div>
                <div className="rl-plot" />
                <Rows count={2} />
              </div>
            </div>
          </>
        )}
        {view === "ledger" && (
          <>
            <div className="rl-tabs">
              <i />
              <i />
              <i />
            </div>
            <div className="rl-list">
              <Rows count={8} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function RefreshLine({ label }: { label: string }) {
  return (
    <div className="riva-refresh-line" role="progressbar" aria-label={label} />
  );
}
