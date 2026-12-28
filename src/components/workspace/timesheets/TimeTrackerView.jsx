"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarRange,
  CheckCircle2,
  Copy,
  DollarSign,
  Play,
  Plus,
  Search,
  Square,
  Timer,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLocalStorage } from "@/lib/storage";
import { PUNCH_EMPLOYEES, REPORT_METADATA, STORAGE_KEYS } from "@/lib/punchReportData";

const STORAGE_EMPLOYEES = STORAGE_KEYS.EMPLOYEES;
const STORAGE_RECORDS = STORAGE_KEYS.RECORDS;
const STORAGE_TIMER = STORAGE_KEYS.TIMER;

const ENTRY_TYPES = ["Work", "WFH", "Half Day"];

function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(Number(sec) || 0));
  const h = String(Math.floor(safe / 3600)).padStart(2, "0");
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function minsToHHMM(totalMins) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
}

function getDayLabel(dateKey) {
  const todayKey = toDateKey(new Date());
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  if (dateKey === todayKey) return "Today";
  if (dateKey === toDateKey(yest)) return "Yesterday";
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function TimeTrackerView() {
  const [employees] = useLocalStorage(STORAGE_EMPLOYEES, null);
  const [records, setRecords, recLoaded] = useLocalStorage(STORAGE_RECORDS, []);
  const [timerState, setTimerState] = useLocalStorage(STORAGE_TIMER, {
    running: false,
    startedAt: null,
    task: "",
    entryType: "Work",
    billable: true,
    employeeId: REPORT_METADATA.defaultEmployeeId,
  });

  const [nowTick, setNowTick] = useState(() => Date.now());
  const [pomodoroOn, setPomodoroOn] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? "" : p)), 2600);
  };

  const safeEmployees = useMemo(
    () => (Array.isArray(employees) && employees.length > 0 ? employees : PUNCH_EMPLOYEES),
    [employees]
  );
  const safeRecords = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records]
  );
  const activeEmpId = timerState?.employeeId || safeEmployees[0].id;
  const activeEmp =
    safeEmployees.find((e) => e.id === activeEmpId) || safeEmployees[0];

  const elapsedSecs =
    timerState?.running && timerState?.startedAt
      ? Math.max(0, Math.floor((nowTick - timerState.startedAt) / 1000))
      : 0;
  const displayClock = pomodoroOn
    ? formatClock(Math.max(0, 25 * 60 - elapsedSecs))
    : formatClock(elapsedSecs);

  const handleStart = (overrides = null) => {
    setTimerState({
      running: true,
      startedAt: Date.now(),
      task: overrides ? overrides.task : timerState?.task || "",
      entryType: overrides ? overrides.entryType : timerState?.entryType || "Work",
      billable: overrides ? Boolean(overrides.billable) : Boolean(timerState?.billable ?? true),
      employeeId: overrides ? overrides.employeeId : activeEmp.id,
    });
    flash("Timer started.");
  };

  const handleStopAndSave = () => {
    const startDt = new Date(timerState?.startedAt || Date.now());
    const endDt = new Date();
    const sMins = startDt.getHours() * 60 + startDt.getMinutes();
    const eMins = Math.max(sMins + 15, endDt.getHours() * 60 + endDt.getMinutes());
    const sStr = minsToHHMM(sMins);
    const eStr = minsToHHMM(eMins);
    const hrs = Number(Math.max(0.25, (eMins - sMins) / 60).toFixed(2));
    const cap = Number(activeEmp.dailyCap) || 8;

    const entry = {
      id: `TOG-LIST-${Date.now()}`,
      employeeId: activeEmp.id,
      date: toDateKey(startDt),
      entryType: timerState?.entryType || "Work",
      startTime: sStr,
      endTime: eStr,
      breakMinutes: 0,
      netHours: hrs,
      regularHours: Math.min(cap, hrs),
      overtimeHours: Number(Math.max(0, hrs - cap).toFixed(2)),
      billable: Boolean(timerState?.billable),
      task: (timerState?.task || "").trim() || "Tracked session",
      notes: `Tracked via Timer • ${activeEmp.client}`,
    };

    setRecords((prev) => [entry, ...(Array.isArray(prev) ? prev : [])]);
    setTimerState({
      running: false,
      startedAt: null,
      task: "",
      entryType: "Work",
      billable: true,
      employeeId: activeEmp.id,
    });
    flash(`Saved ${hrs}h entry (${sStr}–${eStr}) — synced with Calendar.`);
  };

  const handleToggleBillable = (id) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) =>
        r.id === id ? { ...r, billable: !r.billable } : r
      )
    );
  };

  const handleDuplicate = (rec) => {
    const copy = {
      ...rec,
      id: `TOG-DUP-${Date.now()}`,
      date: toDateKey(new Date()),
    };
    setRecords((prev) => [copy, ...(Array.isArray(prev) ? prev : [])]);
    flash("Entry duplicated to today.");
  };

  const handleDelete = (id) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).filter((r) => r.id !== id)
    );
    flash("Entry deleted.");
  };

  // Filter & group records by date (Toggl Track List View)
  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = safeRecords
      .filter((r) => r.employeeId === activeEmp.id)
      .filter((r) =>
        !q ? true : `${r.task} ${r.notes} ${r.entryType} ${r.date}`.toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date) || (b.startTime || "").localeCompare(a.startTime || ""));

    const map = new Map();
    list.forEach((r) => {
      if (!map.has(r.date)) map.set(r.date, []);
      map.get(r.date).push(r);
    });
    return Array.from(map.entries()).map(([dateKey, items]) => ({
      dateKey,
      label: getDayLabel(dateKey),
      items,
      totalHours: Number(
        items.reduce((s, it) => s + (Number(it.netHours) || 0), 0).toFixed(2)
      ),
    }));
  }, [safeRecords, activeEmp.id, search]);

  const todayKey = toDateKey(new Date());
  const todayTotal = grouped.find((g) => g.dateKey === todayKey)?.totalHours || 0;
  const totalTracked = Number(
    grouped.reduce((s, g) => s + g.totalHours, 0).toFixed(1)
  );

  return (
    <div className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Top Toggl-Style Timer Bar */}
      <div className="sticky top-0 z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2.5 px-4 py-3 md:px-6">
          <input
            type="text"
            value={timerState?.task || ""}
            onChange={(e) =>
              setTimerState((prev) => ({ ...(prev || {}), task: e.target.value }))
            }
            placeholder="What are you working on?"
            aria-label="What are you working on"
            className="h-10 min-w-[200px] flex-1 rounded-[var(--radius-md)] border border-transparent bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
          />

          <select
            value={activeEmp.id}
            onChange={(e) =>
              setTimerState((prev) => ({ ...(prev || {}), employeeId: e.target.value }))
            }
            aria-label="Select employee"
            className="h-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            {safeEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>

          <select
            value={timerState?.entryType || "Work"}
            onChange={(e) =>
              setTimerState((prev) => ({ ...(prev || {}), entryType: e.target.value }))
            }
            aria-label="Day type"
            className="h-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            {ENTRY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setPomodoroOn((p) => !p)}
            title="Toggle 25-min Pomodoro countdown"
            className={`inline-flex h-10 cursor-pointer items-center gap-1 rounded-[var(--radius-md)] border px-2.5 text-xs font-medium transition-colors ${
              pomodoroOn
                ? "border-[var(--secondary)] bg-[var(--secondary-subtle)] text-[var(--secondary-text)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">25m</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setTimerState((prev) => ({ ...(prev || {}), billable: !prev?.billable }))
            }
            title="Toggle billable"
            className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border transition-colors ${
              timerState?.billable
                ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-text)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            }`}
          >
            <DollarSign className="h-4 w-4" />
          </button>

          <span className="min-w-[82px] text-center font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
            {displayClock}
          </span>

          <button
            type="button"
            onClick={timerState?.running ? handleStopAndSave : () => handleStart()}
            className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] px-4 text-xs font-bold transition-colors ${
              timerState?.running
                ? "bg-[var(--status-rejected-text)] text-white hover:opacity-90"
                : "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
            }`}
          >
            {timerState?.running ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start</span>
              </>
            )}
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] space-y-4 p-4 md:p-6">
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-approved-text)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Toolbar & Quick Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter entries..."
                className="h-9 w-60 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>

            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
              Today: <strong className="text-[var(--text-primary)]">{todayTotal}h</strong> • Total:{" "}
              <strong className="text-[var(--primary-text)]">{totalTracked}h</strong>
            </span>
          </div>

          <Button variant="outline" size="sm" asChild>
            <Link href="/time-sheets">
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Open Calendar View</span>
            </Link>
          </Button>
        </div>

        {/* Grouped Daily Time Entries List (Toggl Track Style) */}
        {!recLoaded ? (
          <div className="h-64 animate-pulse rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : grouped.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-14 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No tracked entries for {activeEmp.name} yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Hit Start above or drag a block in the Calendar view to log time.
            </p>
            <Button size="sm" className="mt-4" onClick={() => handleStart()}>
              <Plus className="h-3.5 w-3.5" /> Start First Timer
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map((group) => (
              <section
                key={group.dateKey}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {group.label}{" "}
                    <span className="ml-1 font-mono text-[11px] font-normal text-[var(--text-muted)]">
                      {group.dateKey}
                    </span>
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--primary-text)]">
                    {group.totalHours}h
                  </span>
                </div>

                <ul className="divide-y divide-[var(--border-subtle)]">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs transition-colors hover:bg-[var(--bg-canvas)]/60"
                    >
                      <div className="flex min-w-[200px] flex-1 items-center gap-3">
                        <span className="font-medium text-[var(--text-primary)]">
                          {item.task}
                        </span>
                        <span className="rounded-[4px] bg-[var(--secondary-subtle)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--secondary-text)]">
                          {item.entryType} • {activeEmp.client}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleBillable(item.id)}
                          title="Toggle billable"
                          className={`cursor-pointer rounded p-1 ${
                            item.billable
                              ? "text-[var(--primary-text)]"
                              : "text-[var(--text-muted)] opacity-50"
                          }`}
                        >
                          <DollarSign className="h-3.5 w-3.5" />
                        </button>

                        <span className="hidden font-mono text-[11px] text-[var(--text-muted)] sm:inline">
                          {item.startTime !== "—"
                            ? `${item.startTime} – ${item.endTime}`
                            : "Leave"}
                        </span>

                        <span className="min-w-[44px] text-right font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                          {item.netHours}h
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleStart({
                              task: item.task,
                              entryType: item.entryType,
                              billable: item.billable,
                              employeeId: item.employeeId,
                            })
                          }
                          title="Continue timer"
                          aria-label={`Continue ${item.task}`}
                          className="cursor-pointer rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-text)]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(item)}
                          title="Duplicate to today"
                          aria-label="Duplicate entry"
                          className="cursor-pointer rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Delete entry"
                          aria-label="Delete entry"
                          className="cursor-pointer rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--status-rejected-bg)] hover:text-[var(--status-rejected-text)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
