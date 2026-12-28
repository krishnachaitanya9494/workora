export default function LeaveBalanceCard({
  casual = "—",
  sick = "—",
  earned = "—",
}) {
  return (
    <section
      aria-label="Leave Balance"
      className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
    >
      <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
        Leave Balance
      </h3>
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[var(--radius-md)] border border-[var(--status-submitted-border)] bg-[var(--status-submitted-bg)] p-3 text-center">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Casual
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--status-submitted-text)]">
            {casual}
          </div>
        </div>
        <div className="rounded-[var(--radius-md)] border border-[var(--status-pending-border)] bg-[var(--status-pending-bg)] p-3 text-center">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Sick
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--status-pending-text)]">
            {sick}
          </div>
        </div>
        <div className="rounded-[var(--radius-md)] border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] p-3 text-center">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Earned
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--status-approved-text)]">
            {earned}
          </div>
        </div>
      </div>
    </section>
  );
}
