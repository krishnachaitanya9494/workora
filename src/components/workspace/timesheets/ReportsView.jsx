"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLocalStorage } from "@/lib/storage";
import { PUNCH_EMPLOYEES, STORAGE_KEYS } from "@/lib/punchReportData";
import TimesheetModuleView from "./TimesheetModuleView";

const STORAGE_EMPLOYEES = STORAGE_KEYS.EMPLOYEES;
const STORAGE_RECORDS = STORAGE_KEYS.RECORDS;

function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ReportsView() {
  const [employees] = useLocalStorage(STORAGE_EMPLOYEES, null);
  const [records] = useLocalStorage(STORAGE_RECORDS, []);
  const [range, setRange] = useState("all"); // "week" | "month" | "all"
  const [empFilter, setEmpFilter] = useState("All");
  const [hourlyRate, setHourlyRate] = useState("1200");

  const safeEmployees = useMemo(
    () => (Array.isArray(employees) && employees.length > 0 ? employees : PUNCH_EMPLOYEES),
    [employees]
  );
  const empById = useMemo(
    () => new Map(safeEmployees.map((e) => [e.id, e])),
    [safeEmployees]
  );

  const filtered = useMemo(() => {
    const now = new Date();
    const todayKey = toDateKey(now);
    const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    const weekAgoKey = toDateKey(weekAgo);
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-`;

    return (Array.isArray(records) ? records : []).filter((r) => {
      if (empFilter !== "All" && r.employeeId !== empFilter) return false;
      if (range === "week" && (r.date < weekAgoKey || r.date > todayKey)) return false;
      if (range === "month" && !r.date.startsWith(monthPrefix)) return false;
      return true;
    });
  }, [records, empFilter, range]);

  const totals = useMemo(() => {
    const total = filtered.reduce((s, r) => s + (Number(r.netHours) || 0), 0);
    const billable = filtered
      .filter((r) => r.billable)
      .reduce((s, r) => s + (Number(r.netHours) || 0), 0);
    const nonBillable = Math.max(0, total - billable);
    const amount = billable * (Number(hourlyRate) || 0);
    return {
      total: Number(total.toFixed(1)),
      billable: Number(billable.toFixed(1)),
      nonBillable: Number(nonBillable.toFixed(1)),
      amount: Math.round(amount),
    };
  }, [filtered, hourlyRate]);

  // Daily bar chart series
  const dailySeries = useMemo(() => {
    const map = new Map();
    filtered.forEach((r) => {
      if (!map.has(r.date)) map.set(r.date, { date: r.date, billable: 0, nonBillable: 0 });
      const row = map.get(r.date);
      const hrs = Number(r.netHours) || 0;
      if (r.billable) row.billable += hrs;
      else row.nonBillable += hrs;
    });
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
  }, [filtered]);
  const maxDayTotal = Math.max(
    1,
    ...dailySeries.map((d) => d.billable + d.nonBillable)
  );

  // Breakdown by Employee
  const byEmployee = useMemo(() => {
    const map = new Map();
    filtered.forEach((r) => {
      if (!map.has(r.employeeId)) {
        const meta = empById.get(r.employeeId);
        map.set(r.employeeId, {
          id: r.employeeId,
          name: meta?.name || r.employeeId,
          client: meta?.client || "—",
          total: 0,
          billable: 0,
          entries: 0,
        });
      }
      const row = map.get(r.employeeId);
      const hrs = Number(r.netHours) || 0;
      row.total += hrs;
      if (r.billable) row.billable += hrs;
      row.entries += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filtered, empById]);
  const maxEmpHrs = Math.max(1, ...byEmployee.map((e) => e.total));

  const exportCsv = () => {
    const headers = ["Date", "Employee ID", "Employee", "Client", "Type", "Hours", "Billable", "Task"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(","),
      ...filtered.map((r) => {
        const meta = empById.get(r.employeeId);
        return [r.date, r.employeeId, meta?.name || "", meta?.client || "", r.entryType, r.netHours, r.billable ? "Yes" : "No", r.task]
          .map(esc)
          .join(",");
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `workora-summary-report-${toDateKey(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <TimesheetModuleView
      title="Reports"
      subtitle="Live Toggl-style summary reports synced directly with your Timer & Calendar entries."
      stats={[
        { label: "Total Hours", value: `${totals.total}h` },
        { label: "Billable Hours", value: `${totals.billable}h` },
        { label: "Non-Billable Hours", value: `${totals.nonBillable}h` },
        { label: "Billable Amount (INR)", value: `₹${totals.amount.toLocaleString("en-IN")}` },
      ]}
    >
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              {[
                { id: "week", label: "Last 7 Days" },
                { id: "month", label: "This Month" },
                { id: "all", label: "All Time" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`cursor-pointer rounded-[6px] px-3 py-1 text-xs font-medium ${
                    range === opt.id
                      ? "bg-[var(--primary)] font-bold text-white"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              value={empFilter}
              onChange={(e) => setEmpFilter(e.target.value)}
              aria-label="Filter by employee"
              className="h-8 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
            >
              <option value="All">All Employees</option>
              {safeEmployees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <span>Rate ₹/h:</span>
              <input
                type="number"
                min="0"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="h-8 w-20 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs"
              />
            </label>
          </div>

          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </Button>
        </div>

        {/* Daily Bar Chart (Lime = Billable, Mint = Non-billable) */}
        <section className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Daily Hours Breakdown
            </span>
            <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--primary)]" />
                Billable
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--secondary)]" />
                Non-billable
              </span>
            </div>
          </div>

          {dailySeries.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              No time entries logged in this range yet.
            </p>
          ) : (
            <div className="flex h-40 items-end gap-2 pt-4">
              {dailySeries.map((d) => {
                const tot = Number((d.billable + d.nonBillable).toFixed(1));
                const billPct = (d.billable / maxDayTotal) * 100;
                const nonPct = (d.nonBillable / maxDayTotal) * 100;
                return (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.billable}h billable, ${d.nonBillable}h non-billable`}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  >
                    <span className="font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                      {tot}h
                    </span>
                    <div className="flex w-full max-w-10 flex-1 flex-col justify-end overflow-hidden rounded-t-[4px] bg-[var(--bg-surface-subtle)]">
                      {d.nonBillable > 0 && (
                        <div
                          className="w-full bg-[var(--secondary)]"
                          style={{ height: `${nonPct}%` }}
                        />
                      )}
                      {d.billable > 0 && (
                        <div
                          className="w-full bg-[var(--primary)]"
                          style={{ height: `${billPct}%` }}
                        />
                      )}
                    </div>
                    <span className="font-mono text-[9.5px] text-[var(--text-muted)]">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Breakdown by Employee */}
        <section>
          <h3 className="mb-2.5 text-sm font-semibold text-[var(--text-primary)]">
            Breakdown by Employee
          </h3>
          {byEmployee.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No records to summarize yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)]">
              {byEmployee.map((row) => {
                const pct = Math.round((row.total / maxEmpHrs) * 100);
                return (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center gap-4 px-4 py-3 text-xs"
                  >
                    <div className="min-w-[180px]">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {row.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {row.client} • {row.entries} entries
                      </div>
                    </div>
                    <div className="h-2 min-w-[120px] flex-1 overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                      <div
                        className="h-full rounded-full bg-[var(--primary)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="min-w-[90px] text-right font-mono tabular-nums">
                      <div className="font-bold text-[var(--text-primary)]">
                        {row.total.toFixed(1)}h
                      </div>
                      <div className="text-[10.5px] text-[var(--secondary-text)]">
                        {row.billable.toFixed(1)}h bill
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </TimesheetModuleView>
  );
}
