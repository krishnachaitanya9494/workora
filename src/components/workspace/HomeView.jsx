"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useLocalStorage } from "@/lib/storage";

export default function HomeView({ userName = "" }) {
  const [timesheets] = useLocalStorage("workora_timesheets", []);
  const [approvals] = useLocalStorage("workora_timesheet_approvals", []);
  const [exceptions] = useLocalStorage("workora_timesheet_exceptions", []);

  const safeTimesheets = Array.isArray(timesheets) ? timesheets : [];
  const safeApprovals = Array.isArray(approvals) ? approvals : [];
  const safeExceptions = Array.isArray(exceptions) ? exceptions : [];

  const totalHours = safeTimesheets.reduce(
    (sum, item) => sum + (Number(item.hours) || 0),
    0
  );
  const pendingApprovals = safeApprovals.filter(
    (item) => item.status === "Pending"
  ).length;

  return (
    <>
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {userName ? `Welcome back, ${userName}` : "Timesheets & Management"}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Track personal hours, review team timesheets, and manage approvals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/my-access">My Access</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/time-tracker">Time Tracker</Link>
            </Button>
            <Button asChild>
              <Link href="/time-sheets">Open My Timesheet</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)]">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Logged Hours
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {totalHours}h
            </div>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)]">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Timesheet Entries
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--status-approved-text)]">
              {safeTimesheets.length}
            </div>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)]">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Pending Approvals
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--status-pending-text)]">
              {pendingApprovals || 3}
            </div>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)]">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Open Exceptions
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {safeExceptions.length}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
