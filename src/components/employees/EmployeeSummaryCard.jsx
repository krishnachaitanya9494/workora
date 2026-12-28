export default function EmployeeSummaryCard({
  tenure = "—",
  onLeave = "—",
  attendance = "—",
}) {
  return (
    <section
      aria-label="Employee Summary"
      className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
    >
      <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
        Employee Summary
      </h3>
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[var(--radius-md)] border border-[var(--status-submitted-border)] bg-[var(--status-submitted-bg)] p-3 text-center">
          <div className="font-mono text-lg font-bold tabular-nums text-[var(--status-submitted-text)]">
            {tenure}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            Tenure
          </div>
        </div>
        <div className="rounded-[var(--radius-md)] border border-[var(--status-pending-border)] bg-[var(--status-pending-bg)] p-3 text-center">
          <div className="font-mono text-lg font-bold tabular-nums text-[var(--status-pending-text)]">
            {onLeave}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            On Leave
          </div>
        </div>
        <div className="rounded-[var(--radius-md)] border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] p-3 text-center">
          <div className="font-mono text-lg font-bold tabular-nums text-[var(--status-approved-text)]">
            {attendance}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            Attendance
          </div>
        </div>
      </div>
    </section>
  );
}
