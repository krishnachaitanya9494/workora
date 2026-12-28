"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PUNCH_EMPLOYEES, STORAGE_KEYS } from "@/lib/punchReportData";
import {
  DISCREPANCY_NOTES_KEY,
  RECONCILIATION_TOLERANCE_MINUTES,
  SELF_STORAGE_KEY,
  WEEK_SUBMISSIONS_KEY,
  buildInitialSelfEntries,
  computeReconciliation,
} from "@/lib/reconciliation";
import { useLocalStorage } from "@/lib/storage";

const EMP_SESSION_KEY = "workora_employee_session_v1";

const TYPE_STYLE = {
  Work: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  WFH: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
  "Half Day": "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  Leave: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
};

function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function getWeekDays(anchorDate) {
  const dt = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate()
  );
  const dow = dt.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setDate(dt.getDate() + diff);
  const todayKey = toDateKey(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + i);
    const key = toDateKey(d);
    return {
      date: d,
      dateKey: key,
      dayShort: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString("en-US", { month: "short" }),
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
      isToday: key === todayKey,
    };
  });
}

function calcNetHours(startTime, endTime, breakMinutes = 60, entryType = "Work") {
  if (entryType === "Leave") return 0;
  if (!startTime || !endTime || !startTime.includes(":") || !endTime.includes(":")) {
    return 0;
  }
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
  const gross = eh * 60 + em - (sh * 60 + sm);
  if (gross <= 0) return 0;
  const net = Math.max(0, gross - Math.max(0, Number(breakMinutes) || 0));
  return Number((net / 60).toFixed(2));
}

function formatDuration(decimalHours) {
  const totalMins = Math.round((Number(decimalHours) || 0) * 60);
  if (totalMins <= 0) return "0m";
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function getInitials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "EM"
  );
}

function isRowDirty(draft, saved) {
  if (!draft) return false;
  if (!saved) return Boolean(draft._touched);
  return (
    draft.entryType !== (saved.entryType || "Work") ||
    draft.startTime !== (saved.startTime || "09:00") ||
    draft.endTime !== (saved.endTime || "18:00") ||
    String(draft.breakMinutes) !== String(saved.breakMinutes ?? 60) ||
    (draft.notes || "") !== (saved.notes || "")
  );
}

export default function EmployeePortalView() {
  const [employees] = useLocalStorage(STORAGE_KEYS.EMPLOYEES, PUNCH_EMPLOYEES);
  const [adminRecords] = useLocalStorage(STORAGE_KEYS.RECORDS, []);
  const [selfEntries, setSelfEntries, selfLoaded] = useLocalStorage(
    SELF_STORAGE_KEY,
    null
  );
  const [weekSubmissions, setWeekSubmissions] = useLocalStorage(
    WEEK_SUBMISSIONS_KEY,
    {}
  );
  const [discrepancyNotes, setDiscrepancyNotes] = useLocalStorage(
    DISCREPANCY_NOTES_KEY,
    {}
  );
  const [sessionEmpId, setSessionEmpId, sessionLoaded] = useLocalStorage(
    EMP_SESSION_KEY,
    null
  );

  const [pickerEmpId, setPickerEmpId] = useState("DEMO-001");
  const [pickerSearch, setPickerSearch] = useState("");
  const [anchorDate, setAnchorDate] = useState(() => new Date(2026, 10, 23));
  const [activeTab, setActiveTab] = useState("week"); // "week" | "month"
  const [expandedWeekends, setExpandedWeekends] = useState({});
  const [drafts, setDrafts] = useState({});
  const [openClarifyDate, setOpenClarifyDate] = useState(null);
  const [clarifyDraft, setClarifyDraft] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!selfLoaded) return;
    if (selfEntries === null) {
      setSelfEntries(buildInitialSelfEntries());
    }
  }, [selfLoaded, selfEntries, setSelfEntries]);

  const safeEmployees = useMemo(
    () =>
      Array.isArray(employees) && employees.length > 0
        ? employees
        : PUNCH_EMPLOYEES,
    [employees]
  );
  const safeSelfEntries = useMemo(
    () => (Array.isArray(selfEntries) ? selfEntries : []),
    [selfEntries]
  );
  const activeEmployee = useMemo(
    () => safeEmployees.find((e) => e.id === sessionEmpId) || null,
    [safeEmployees, sessionEmpId]
  );

  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const monthPrefix = `${anchorDate.getFullYear()}-${String(
    anchorDate.getMonth() + 1
  ).padStart(2, "0")}-`;
  const monthName = anchorDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const savedByDate = useMemo(() => {
    const map = new Map();
    if (!activeEmployee) return map;
    safeSelfEntries.forEach((s) => {
      if (s.employeeId === activeEmployee.id) map.set(s.date, s);
    });
    return map;
  }, [safeSelfEntries, activeEmployee]);

  // #1 Week Submission Status ("Draft" | "Submitted" | "Verified")
  const weekKey = `${activeEmployee?.id || ""}|${weekDays[0].dateKey}`;
  const weekSub =
    weekSubmissions && typeof weekSubmissions === "object"
      ? weekSubmissions[weekKey]
      : null;
  const weekStatus = weekSub?.status || "Draft";
  const isWeekLocked = weekStatus === "Submitted" || weekStatus === "Verified";

  // #3 Discrepancy Status Map (NO raw Admin punch times leaked to employee!)
  const discrepancyByDate = useMemo(() => {
    const map = new Map();
    if (!activeEmployee || !Array.isArray(adminRecords) || adminRecords.length === 0) {
      return map;
    }
    const result = computeReconciliation({
      employees: [activeEmployee],
      adminRecords,
      selfEntries: safeSelfEntries,
      monthPrefix,
      toleranceMinutes: RECONCILIATION_TOLERANCE_MINUTES,
    });
    result.rows.forEach((r) => {
      if (r.isFlagged) {
        map.set(r.date, { status: r.status });
      }
    });
    return map;
  }, [activeEmployee, adminRecords, safeSelfEntries, monthPrefix]);

  const monthFlaggedDates = useMemo(
    () => Array.from(discrepancyByDate.keys()).sort(),
    [discrepancyByDate]
  );

  // #1 Submit Week for Review
  const handleSubmitWeek = () => {
    if (!activeEmployee) return;
    if (dirtyDateKeys.length > 0) {
      handleSaveAllDirty();
    }
    setWeekSubmissions((prev) => ({
      ...(prev && typeof prev === "object" ? prev : {}),
      [weekKey]: {
        status: "Submitted",
        submittedAt: new Date().toISOString(),
        employeeId: activeEmployee.id,
        weekStart: weekDays[0].dateKey,
      },
    }));
    flash("Week submitted for Admin review & locked.");
  };

  const handleReopenWeek = () => {
    if (!activeEmployee || weekStatus !== "Submitted") return;
    setWeekSubmissions((prev) => {
      const next = { ...(prev && typeof prev === "object" ? prev : {}) };
      delete next[weekKey];
      return next;
    });
    flash("Week reopened for edits.");
  };

  // #2 Copy Previous Week (1-Click)
  const handleCopyLastWeek = () => {
    if (!activeEmployee || isWeekLocked) return;
    let copied = 0;
    setDrafts((prev) => {
      const copy = { ...prev };
      weekDays.forEach((d) => {
        if (d.isWeekend) return;
        const prevDt = new Date(
          d.date.getFullYear(),
          d.date.getMonth(),
          d.date.getDate() - 7
        );
        const prevKey = toDateKey(prevDt);
        const prevEntry = savedByDate.get(prevKey);
        if (prevEntry) {
          copy[d.dateKey] = {
            entryType: prevEntry.entryType || "Work",
            startTime:
              prevEntry.startTime === "—" ? "09:00" : prevEntry.startTime || "09:00",
            endTime:
              prevEntry.endTime === "—" ? "18:00" : prevEntry.endTime || "18:00",
            breakMinutes: String(prevEntry.breakMinutes ?? 60),
            notes: prevEntry.notes || "",
            _touched: true,
          };
          copied += 1;
        }
      });
      return copy;
    });
    if (copied === 0) {
      flash("No saved entries found in the previous week to copy.");
    } else {
      flash(`Copied ${copied} day(s) from last week — click Save Changes to confirm.`);
    }
  };

  // #3 Save Clarification Note
  const handleSaveClarification = (dateKey) => {
    if (!activeEmployee) return;
    const note = clarifyDraft.trim();
    if (!note) {
      flash("Please enter a short explanation first.");
      return;
    }
    const key = `${activeEmployee.id}|${dateKey}`;
    setDiscrepancyNotes((prev) => ({
      ...(prev && typeof prev === "object" ? prev : {}),
      [key]: {
        note,
        submittedAt: new Date().toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      },
    }));
    setOpenClarifyDate(null);
    setClarifyDraft("");
    flash(`Clarification sent to Admin for ${dateKey}.`);
  };

  // Reset drafts whenever employee or active week changes
  useEffect(() => {
    if (!activeEmployee) return;
    const next = {};
    const expand = {};
    weekDays.forEach((d) => {
      const existing = savedByDate.get(d.dateKey);
      next[d.dateKey] = existing
        ? {
            entryType: existing.entryType || "Work",
            startTime: existing.startTime === "—" ? "09:00" : existing.startTime || "09:00",
            endTime: existing.endTime === "—" ? "18:00" : existing.endTime || "18:00",
            breakMinutes: String(existing.breakMinutes ?? 60),
            notes: existing.notes || "",
            _touched: false,
          }
        : {
            entryType: "Work",
            startTime: "09:00",
            endTime: "18:00",
            breakMinutes: "60",
            notes: "",
            _touched: false,
          };
      if (d.isWeekend && existing) expand[d.dateKey] = true;
    });
    setDrafts(next);
    setExpandedWeekends(expand);
  }, [activeEmployee, weekDays, savedByDate]);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? "" : p)), 3000);
  };

  const updateDraft = (dateKey, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [dateKey]: { ...(prev[dateKey] || {}), ...patch, _touched: true },
    }));
  };

  const buildEntryPayload = (dateKey, row) => {
    const netHours = calcNetHours(
      row.startTime,
      row.endTime,
      row.breakMinutes,
      row.entryType
    );
    return {
      id: `SELF-${activeEmployee.id}-${dateKey}`,
      employeeId: activeEmployee.id,
      date: dateKey,
      entryType: row.entryType,
      startTime: row.entryType === "Leave" ? "—" : row.startTime,
      endTime: row.entryType === "Leave" ? "—" : row.endTime,
      breakMinutes: row.entryType === "Leave" ? 0 : Number(row.breakMinutes) || 0,
      netHours,
      notes: (row.notes || "").trim(),
      submittedAt: new Date().toISOString(),
    };
  };

  const handleSaveDay = (dateKey) => {
    if (!activeEmployee) return;
    const row = drafts[dateKey];
    if (!row) return;
    const entry = buildEntryPayload(dateKey, row);
    if (entry.entryType !== "Leave" && entry.netHours <= 0) {
      flash("End time must be after start time (minus break).");
      return;
    }
    setSelfEntries((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      const idx = list.findIndex(
        (s) => s.employeeId === entry.employeeId && s.date === entry.date
      );
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = entry;
        return copy;
      }
      return [...list, entry];
    });
    flash(
      entry.entryType === "Leave"
        ? `Saved Leave for ${dateKey}.`
        : `Saved ${entry.netHours}h for ${dateKey}.`
    );
  };

  const dirtyDateKeys = useMemo(
    () =>
      weekDays
        .map((d) => d.dateKey)
        .filter((dk) => isRowDirty(drafts[dk], savedByDate.get(dk))),
    [weekDays, drafts, savedByDate]
  );

  const handleSaveAllDirty = () => {
    if (!activeEmployee || dirtyDateKeys.length === 0) return;
    const toSave = [];
    for (const dk of dirtyDateKeys) {
      const entry = buildEntryPayload(dk, drafts[dk]);
      if (entry.entryType !== "Leave" && entry.netHours <= 0) {
        flash(`Invalid time range on ${dk}.`);
        return;
      }
      toSave.push(entry);
    }
    setSelfEntries((prev) => {
      const map = new Map(
        (Array.isArray(prev) ? prev : []).map((s) => [`${s.employeeId}|${s.date}`, s])
      );
      toSave.forEach((e) => map.set(`${e.employeeId}|${e.date}`, e));
      return Array.from(map.values());
    });
    flash(`Saved ${toSave.length} day${toSave.length === 1 ? "" : "s"}.`);
  };

  const handleFillStandardWeek = () => {
    const missing = weekDays.filter((d) => !d.isWeekend && !savedByDate.get(d.dateKey));
    if (missing.length === 0) {
      flash("All weekdays already logged for this week.");
      return;
    }
    setDrafts((prev) => {
      const copy = { ...prev };
      missing.forEach((d) => {
        copy[d.dateKey] = {
          entryType: "Work",
          startTime: "09:00",
          endTime: "18:00",
          breakMinutes: "60",
          notes: "Standard shift",
          _touched: true,
        };
      });
      return copy;
    });
    flash(`Filled ${missing.length} missing weekday(s) — click Save Changes to submit.`);
  };

  const handleDeleteDay = (dateKey) => {
    if (!activeEmployee) return;
    setSelfEntries((prev) =>
      (Array.isArray(prev) ? prev : []).filter(
        (s) => !(s.employeeId === activeEmployee.id && s.date === dateKey)
      )
    );
    flash(`Removed entry for ${dateKey}.`);
  };

  const myMonthEntries = useMemo(() => {
    if (!activeEmployee) return [];
    return safeSelfEntries
      .filter(
        (s) => s.employeeId === activeEmployee.id && s.date.startsWith(monthPrefix)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [safeSelfEntries, activeEmployee, monthPrefix]);

  const myMonthTotal = Number(
    myMonthEntries.reduce((s, r) => s + (Number(r.netHours) || 0), 0).toFixed(1)
  );
  const myWeekSaved = Number(
    weekDays
      .reduce((sum, d) => sum + Number(savedByDate.get(d.dateKey)?.netHours || 0), 0)
      .toFixed(1)
  );
  const weekdaysLogged = weekDays.filter(
    (d) => !d.isWeekend && savedByDate.has(d.dateKey)
  ).length;
  const weekPct = Math.min(100, Math.round((myWeekSaved / 40) * 100));

  if (!sessionLoaded || !selfLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-[#0f172a]">
        <div className="h-64 w-full max-w-md animate-pulse rounded-[14px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }

  // Signed-out: Clean Split Enterprise Employee Sign-In Screen
  if (!activeEmployee) {
    const q = pickerSearch.trim().toLowerCase();
    const filteredPicker = safeEmployees.filter(
      (e) =>
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q)
    );
    const selectedPickerEmp =
      safeEmployees.find((e) => e.id === pickerEmpId) || safeEmployees[0];

    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-4 md:p-6">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-white shadow-lg md:grid-cols-[1fr_1.15fr] dark:border-slate-800 dark:bg-[#111827]">
          {/* Left Brand Panel */}
          <div className="hidden flex-col justify-between bg-[#0f172a] p-8 text-white md:flex">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white">
                  <UserCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-sm font-bold leading-tight">Workora</div>
                  <div className="text-[11px] text-slate-400">
                    Costaff Global Pvt Ltd
                  </div>
                </div>
              </div>

              <h2 className="mt-10 text-2xl font-bold leading-snug tracking-tight">
                Log your hours.
                <br />
                Stay in sync.
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                Submit your daily working hours directly to HR &amp; Operations for
                variance review against uploaded attendance records.
              </p>

              <ul className="mt-8 space-y-3 text-xs text-slate-300">
                {[
                  "Weekly entry with 1-click Copy Last Week",
                  "Clear hours & overtime in Xh Ym format",
                  "Direct clarification notes for flagged days",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-emerald-400">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-white/10 pt-4 text-[11px] text-slate-400">
              {safeEmployees.length} active employees • Local demo session
            </div>
          </div>

          {/* Right Searchable Account Picker */}
          <div className="flex flex-col justify-between p-6 md:p-8">
            <div>
              <div className="mb-5 flex items-center gap-3 md:mb-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white md:hidden">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Employee Time Portal
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Search or select your employee account to continue.
                  </p>
                </div>
              </div>

              {/* Search Input */}
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search by name or employee ID..."
                  aria-label="Search employee account"
                  className="h-9 rounded-[9px] border-slate-200 bg-slate-50 pl-9 text-xs focus:bg-white dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {/* Clean Scrollable Account List */}
              <div
                role="listbox"
                aria-label="Employee accounts"
                className="max-h-[260px] space-y-1 overflow-y-auto pr-1"
              >
                {filteredPicker.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No matching employee found.
                  </p>
                ) : (
                  filteredPicker.map((emp) => {
                    const selected = emp.id === pickerEmpId;
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => setPickerEmpId(emp.id)}
                        onDoubleClick={() => setSessionEmpId(emp.id)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? "border-[var(--primary)] bg-[var(--primary-soft)]/70 text-[var(--primary-text)]"
                            : "border-transparent bg-slate-50/70 text-slate-800 hover:border-slate-200 hover:bg-slate-100/80 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                            selected
                              ? "bg-[var(--primary)] text-white"
                              : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {getInitials(emp.name)}
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-xs font-semibold">
                            {emp.name}
                          </span>
                          <span className="block font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                            ID: {emp.id}
                          </span>
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[var(--primary-text)]" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-5">
              <Button
                type="button"
                className="h-10 w-full rounded-[10px] bg-[var(--primary)] text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
                onClick={() => setSessionEmpId(pickerEmpId)}
              >
                <Clock className="h-4 w-4" />
                <span>
                  Continue as {selectedPickerEmp?.name?.split(" ")[0] || "Employee"}
                </span>
              </Button>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <Link
                  href="/time-sheets"
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" /> Workspace
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--primary-text)] hover:underline"
                >
                  <ShieldCheck className="h-3 w-3" /> Admin Portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Signed-in: Crisp High-Contrast Enterprise Employee Timesheet
  return (
    <div className="min-h-screen bg-[#eef2f7] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Grounded Deep Navy Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-[#0f172a] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xs font-bold text-white ring-2 ring-white/15">
              {getInitials(activeEmployee.name)}
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-white">
                {activeEmployee.name}
              </div>
              <div className="font-mono text-[11px] text-slate-300">
                ID: {activeEmployee.id} • Costaff Global
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
              <span>Admin</span>
            </Link>
            <button
              type="button"
              onClick={() => setSessionEmpId(null)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Switch</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* #3 Discrepancy Alert Banner (No raw Admin punch times revealed) */}
        {monthFlaggedDates.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>
                  {monthFlaggedDates.length} day{monthFlaggedDates.length === 1 ? " needs" : "s need"} clarification
                </strong>{" "}
                in {monthName} after Admin comparison. Click a flagged day below to add a short note.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {monthFlaggedDates.slice(0, 4).map((dk) => {
                const hasNote = Boolean(
                  discrepancyNotes?.[`${activeEmployee.id}|${dk}`]?.note
                );
                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => {
                      const [y, m, day] = dk.split("-").map(Number);
                      setAnchorDate(new Date(y, m - 1, day));
                      setActiveTab("week");
                      setOpenClarifyDate(dk);
                      setClarifyDraft(
                        discrepancyNotes?.[`${activeEmployee.id}|${dk}`]?.note || ""
                      );
                    }}
                    className={`cursor-pointer rounded-[6px] border px-2 py-0.5 font-mono text-[10.5px] font-bold transition-colors ${
                      hasNote
                        ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                        : "border-amber-300 bg-white text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    {dk.slice(5)}
                    {hasNote ? " ✓" : ""}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3-Card Summary Row with Solid Brand Accent Tops */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="rounded-[12px] border border-slate-200 border-t-[3px] border-t-[#2563eb] bg-white p-4 shadow-sm dark:border-slate-800 dark:border-t-[#3b82f6] dark:bg-[#111827]">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>This Week</span>
              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#2563eb] dark:bg-blue-950/60 dark:text-blue-300">
                {weekPct}%
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#1d4ed8] dark:text-blue-400">
                {formatDuration(myWeekSaved)}
              </span>
              <span className="text-xs text-slate-400">/ 40h goal</span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#2563eb] transition-all"
                style={{ width: `${weekPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-[12px] border border-slate-200 border-t-[3px] border-t-[#059669] bg-white p-4 shadow-sm dark:border-slate-800 dark:border-t-[#10b981] dark:bg-[#111827]">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Weekdays Logged
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#047857] dark:text-emerald-400">
                {weekdaysLogged}
              </span>
              <span className="text-xs text-slate-400">/ 5 days</span>
            </div>
            <div className="mt-2 text-[11px] font-medium">
              {weekdaysLogged >= 5 ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  All weekdays submitted
                </span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">
                  {5 - weekdaysLogged} weekday{5 - weekdaysLogged === 1 ? "" : "s"} remaining
                </span>
              )}
            </div>
          </div>

          <div className="rounded-[12px] border border-slate-200 border-t-[3px] border-t-[#4f46e5] bg-white p-4 shadow-sm dark:border-slate-800 dark:border-t-[#6366f1] dark:bg-[#111827]">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {monthName}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#4338ca] dark:text-indigo-400">
                {formatDuration(myMonthTotal)}
              </span>
              <span className="text-xs text-slate-400">saved total</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {myMonthEntries.length} day{myMonthEntries.length === 1 ? "" : "s"} recorded
            </div>
          </div>
        </div>

        {/* Main Card: Clean Tabbed Weekly Entry / Monthly Log */}
        <section className="overflow-hidden rounded-[14px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#f8fafc] px-5 py-3.5 dark:border-slate-800 dark:bg-[#0f172a]/70">
            <div className="flex flex-wrap items-center gap-3">
              {/* Tabs */}
              <div className="inline-flex rounded-[9px] border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setActiveTab("week")}
                  className={`cursor-pointer rounded-[7px] px-3 py-1.5 font-semibold transition-colors ${
                    activeTab === "week"
                      ? "bg-[#0f172a] text-white dark:bg-[#2563eb]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  Weekly Entry
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("calendar")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-semibold transition-colors ${
                    activeTab === "calendar"
                      ? "bg-[#0f172a] text-white dark:bg-[#2563eb]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span>Calendar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("month")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-semibold transition-colors ${
                    activeTab === "month"
                      ? "bg-[#0f172a] text-white dark:bg-[#2563eb]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  <span>Monthly Log ({myMonthEntries.length})</span>
                </button>
              </div>

              {/* Week / Month Switcher */}
              <div className="inline-flex items-center rounded-[8px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  aria-label="Previous period"
                  onClick={() =>
                    setAnchorDate((p) =>
                      activeTab === "calendar"
                        ? new Date(p.getFullYear(), p.getMonth() - 1, 1)
                        : new Date(p.getFullYear(), p.getMonth(), p.getDate() - 7)
                    )
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-l-[8px] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[155px] border-x border-slate-200 px-3 text-center text-xs font-semibold tabular-nums dark:border-slate-700">
                  {activeTab === "calendar"
                    ? monthName
                    : `${weekDays[0].monthShort} ${weekDays[0].dayNum} – ${weekDays[6].monthShort} ${weekDays[6].dayNum}, ${weekDays[6].date.getFullYear()}`}
                </span>
                <button
                  type="button"
                  aria-label="Next period"
                  onClick={() =>
                    setAnchorDate((p) =>
                      activeTab === "calendar"
                        ? new Date(p.getFullYear(), p.getMonth() + 1, 1)
                        : new Date(p.getFullYear(), p.getMonth(), p.getDate() + 7)
                    )
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-r-[8px] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {activeTab === "week" && (
              <div className="flex flex-wrap items-center gap-2">
                {/* #1 Week Status Badge */}
                <span
                  className={`inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 text-[11px] font-bold ${
                    weekStatus === "Verified"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : weekStatus === "Submitted"
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {isWeekLocked && <Lock className="h-3 w-3" />}
                  {weekStatus}
                </span>

                {!isWeekLocked ? (
                  <>
                    {/* #2 Copy Previous Week */}
                    <button
                      type="button"
                      onClick={handleCopyLastWeek}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5 text-slate-500" />
                      <span>Copy Last Week</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleFillStandardWeek}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      <span>Fill 9–6</span>
                    </button>

                    <button
                      type="button"
                      disabled={dirtyDateKeys.length === 0}
                      onClick={handleSaveAllDirty}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-semibold transition-all ${
                        dirtyDateKeys.length > 0
                          ? "cursor-pointer bg-[#2563eb] text-white shadow-sm hover:bg-[#1d4ed8]"
                          : "cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                      }`}
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>
                        Save
                        {dirtyDateKeys.length > 0 ? ` (${dirtyDateKeys.length})` : ""}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSubmitWeek}
                      disabled={weekdaysLogged === 0 && dirtyDateKeys.length === 0}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-semibold transition-all ${
                        weekdaysLogged > 0 || dirtyDateKeys.length > 0
                          ? "cursor-pointer bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                          : "cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Submit Week</span>
                    </button>
                  </>
                ) : (
                  weekStatus === "Submitted" && (
                    <button
                      type="button"
                      onClick={handleReopenWeek}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reopen</span>
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          {activeTab === "week" ? (
            <div className="overflow-x-auto">
              {/* Crisp Aligned Header Row */}
              <div className="hidden min-w-[880px] grid-cols-[120px_104px_112px_112px_74px_minmax(140px,1fr)_64px_60px_92px_36px] items-center gap-2.5 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 md:grid dark:border-slate-800 dark:bg-slate-900/50">
                <span>Day</span>
                <span>Type</span>
                <span>Start</span>
                <span>End</span>
                <span>Break (m)</span>
                <span>Note</span>
                <span className="text-right">Hours</span>
                <span className="text-right">OT</span>
                <span className="text-center">Status</span>
                <span />
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {weekDays.map((d) => {
                  const saved = savedByDate.get(d.dateKey);
                  const row = drafts[d.dateKey] || {
                    entryType: "Work",
                    startTime: "09:00",
                    endTime: "18:00",
                    breakMinutes: "60",
                    notes: "",
                  };
                  const dirty = isRowDirty(row, saved);
                  const liveHrs = calcNetHours(
                    row.startTime,
                    row.endTime,
                    row.breakMinutes,
                    row.entryType
                  );
                  const liveOt =
                    row.entryType === "Leave"
                      ? 0
                      : d.isWeekend
                      ? liveHrs
                      : Number(Math.max(0, liveHrs - 8).toFixed(2));
                  const isCollapsedWeekend =
                    d.isWeekend && !saved && !dirty && !expandedWeekends[d.dateKey];

                  if (isCollapsedWeekend) {
                    return (
                      <div
                        key={d.dateKey}
                        className="flex items-center justify-between bg-slate-50/60 px-5 py-2.5 text-xs text-slate-500 dark:bg-slate-900/30 dark:text-slate-400"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 font-mono text-[10px] font-bold uppercase text-slate-400">
                            {d.dayShort}
                          </span>
                          <span className="font-medium">
                            {d.monthShort} {d.dayNum}
                          </span>
                          <span className="text-[11px] text-slate-400">• Weekend off</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedWeekends((p) => ({ ...p, [d.dateKey]: true }))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-white hover:text-[#2563eb] dark:hover:bg-slate-800"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Log Overtime</span>
                        </button>
                      </div>
                    );
                  }

                  const flag = discrepancyByDate.get(d.dateKey);
                  const savedNote =
                    discrepancyNotes?.[`${activeEmployee.id}|${d.dateKey}`]?.note || "";
                  const isClarifyOpen = openClarifyDate === d.dateKey;

                  return (
                    <div key={d.dateKey}>
                    <div
                      className={`grid grid-cols-1 items-center gap-2.5 px-5 py-3 transition-colors md:min-w-[880px] md:grid-cols-[120px_104px_112px_112px_74px_minmax(140px,1fr)_64px_60px_92px_36px] ${
                        dirty
                          ? "bg-blue-50/40 dark:bg-blue-950/15"
                          : flag
                          ? "bg-amber-50/35 dark:bg-amber-950/10"
                          : "hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                      }`}
                    >
                      {/* Day */}
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-[8px] font-bold tabular-nums ${
                            d.isToday
                              ? "bg-[#2563eb] text-white"
                              : "border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          }`}
                        >
                          <span className="text-[8.5px] font-semibold uppercase leading-none opacity-75">
                            {d.dayShort}
                          </span>
                          <span className="mt-0.5 text-xs leading-none">
                            {d.dayNum}
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-semibold">
                            {d.monthShort} {d.dayNum}
                          </div>
                          {flag && (
                            <button
                              type="button"
                              onClick={() => {
                                if (isClarifyOpen) {
                                  setOpenClarifyDate(null);
                                } else {
                                  setOpenClarifyDate(d.dateKey);
                                  setClarifyDraft(savedNote);
                                }
                              }}
                              className={`mt-0.5 inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold leading-none ${
                                savedNote
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                              }`}
                            >
                              <MessageSquare className="h-2.5 w-2.5" />
                              {savedNote ? "Replied" : "Clarify"}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Type */}
                      <select
                        disabled={isWeekLocked}
                        value={row.entryType}
                        onChange={(e) =>
                          updateDraft(d.dateKey, { entryType: e.target.value })
                        }
                        aria-label={`Type for ${d.dateKey}`}
                        className={`h-8 rounded-[7px] border px-2 text-[11px] font-semibold focus:outline-none disabled:opacity-70 ${
                          TYPE_STYLE[row.entryType] || TYPE_STYLE.Work
                        }`}
                      >
                        <option value="Work">Work</option>
                        <option value="WFH">WFH</option>
                        <option value="Half Day">Half Day</option>
                        <option value="Leave">Leave</option>
                      </select>

                      {/* Start */}
                      {row.entryType !== "Leave" ? (
                        <Input
                          disabled={isWeekLocked}
                          type="time"
                          value={row.startTime}
                          onChange={(e) =>
                            updateDraft(d.dateKey, { startTime: e.target.value })
                          }
                          aria-label={`Start time for ${d.dateKey}`}
                          className="h-8 rounded-[7px] border-slate-200 bg-white font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      ) : (
                        <span className="px-2 text-xs text-slate-400">—</span>
                      )}

                      {/* End */}
                      {row.entryType !== "Leave" ? (
                        <Input
                          disabled={isWeekLocked}
                          type="time"
                          value={row.endTime}
                          onChange={(e) =>
                            updateDraft(d.dateKey, { endTime: e.target.value })
                          }
                          aria-label={`End time for ${d.dateKey}`}
                          className="h-8 rounded-[7px] border-slate-200 bg-white font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      ) : (
                        <span className="px-2 text-xs text-slate-400">—</span>
                      )}

                      {/* Break */}
                      {row.entryType !== "Leave" ? (
                        <Input
                          disabled={isWeekLocked}
                          type="number"
                          min="0"
                          max="360"
                          value={row.breakMinutes}
                          onChange={(e) =>
                            updateDraft(d.dateKey, { breakMinutes: e.target.value })
                          }
                          aria-label={`Break minutes for ${d.dateKey}`}
                          className="h-8 rounded-[7px] border-slate-200 bg-white text-center font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      ) : (
                        <span className="text-center text-xs text-slate-400">—</span>
                      )}

                      {/* Note */}
                      <Input
                        disabled={isWeekLocked}
                        value={row.notes}
                        onChange={(e) =>
                          updateDraft(d.dateKey, { notes: e.target.value })
                        }
                        placeholder="Add short note..."
                        aria-label={`Note for ${d.dateKey}`}
                        className="h-8 rounded-[7px] border-slate-200 bg-white text-xs dark:border-slate-700 dark:bg-slate-900"
                      />

                      {/* Hours */}
                      <span className="text-right font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                        {row.entryType === "Leave" ? "0m" : formatDuration(liveHrs)}
                      </span>

                      {/* OT */}
                      <span className="text-right font-mono text-xs font-bold tabular-nums">
                        {liveOt > 0 ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10.5px] text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            +{formatDuration(liveOt)}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </span>

                      {/* Status / Save button (only blue when dirty!) */}
                      <div className="flex justify-center">
                        {isWeekLocked ? (
                          <span className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-[7px] bg-blue-50 text-[10.5px] font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            <Lock className="h-2.5 w-2.5" />
                            <span>{weekStatus}</span>
                          </span>
                        ) : dirty ? (
                          <button
                            type="button"
                            onClick={() => handleSaveDay(d.dateKey)}
                            className="inline-flex h-7 w-full cursor-pointer items-center justify-center gap-1 rounded-[7px] bg-[#2563eb] px-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
                          >
                            <Save className="h-3 w-3" />
                            <span>Save</span>
                          </button>
                        ) : saved ? (
                          <span className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-[7px] bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <Check className="h-3 w-3" />
                            <span>Saved</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400">
                            Empty
                          </span>
                        )}
                      </div>

                      {/* Fixed-width Delete Slot (keeps ALL rows aligned!) */}
                      <div className="flex justify-end">
                        {saved && !isWeekLocked ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteDay(d.dateKey)}
                            title="Remove saved entry"
                            aria-label={`Delete entry for ${d.dateKey}`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="h-7 w-7" />
                        )}
                      </div>
                    </div>

                    {/* #3 Inline Discrepancy Clarification Box */}
                    {isClarifyOpen && flag && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-amber-200/70 bg-amber-50/70 px-5 py-2.5 text-xs dark:border-amber-800/50 dark:bg-amber-950/30">
                        <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          {flag.status}
                        </span>
                        <Input
                          value={clarifyDraft}
                          onChange={(e) => setClarifyDraft(e.target.value)}
                          placeholder="Explain why (e.g., extended client deployment, WFH, forgot to log)..."
                          className="h-8 min-w-[220px] flex-1 bg-white text-xs dark:bg-slate-900"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSaveClarification(d.dateKey)}
                          className="h-8"
                        >
                          Send Note
                        </Button>
                        <button
                          type="button"
                          onClick={() => setOpenClarifyDate(null)}
                          className="cursor-pointer px-2 text-xs text-slate-500 hover:text-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeTab === "calendar" ? (() => {
            const year = anchorDate.getFullYear();
            const month = anchorDate.getMonth();
            const first = new Date(year, month, 1);
            const gridStart = new Date(year, month, 1 - first.getDay());
            const cells = [];
            for (let i = 0; i < 42; i += 1) {
              const dt = new Date(
                gridStart.getFullYear(),
                gridStart.getMonth(),
                gridStart.getDate() + i
              );
              const key = toDateKey(dt);
              cells.push({
                date: dt,
                dateKey: key,
                dayNum: dt.getDate(),
                isCurrentMonth: dt.getMonth() === month,
                isWeekend: dt.getDay() === 0 || dt.getDay() === 6,
              });
            }
            // Trim trailing empty 6th row
            if (cells.slice(35).every((c) => !c.isCurrentMonth)) {
              cells.splice(35, 7);
            }

            return (
              <div>
                <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/80 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="py-2.5">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
                  {cells.map((c) => {
                    const entry = savedByDate.get(c.dateKey);
                    const hasFlag = discrepancyByDate.has(c.dateKey);

                    let tileCls = "bg-white hover:bg-slate-50 dark:bg-[#111827] dark:hover:bg-slate-800/40";
                    let badge = null;

                    if (!c.isCurrentMonth) {
                      tileCls = "bg-slate-50/50 opacity-40 dark:bg-slate-900/30";
                    } else if (entry) {
                      if (entry.entryType === "Leave") {
                        tileCls = "bg-rose-50/80 hover:bg-rose-100/70 dark:bg-rose-950/30";
                        badge = (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                            Leave
                          </span>
                        );
                      } else if (entry.entryType === "Half Day") {
                        tileCls = "bg-amber-50/80 hover:bg-amber-100/70 dark:bg-amber-950/30";
                        badge = (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                            {formatDuration(entry.netHours)} · HD
                          </span>
                        );
                      } else {
                        tileCls = "bg-emerald-50/70 hover:bg-emerald-100/70 dark:bg-emerald-950/25";
                        badge = (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                            {formatDuration(entry.netHours)}
                          </span>
                        );
                      }
                    } else if (c.isWeekend) {
                      tileCls = "bg-slate-50/70 hover:bg-slate-100/70 dark:bg-slate-900/40";
                      badge = (
                        <span className="text-[10px] font-medium text-slate-400">
                          Weekend
                        </span>
                      );
                    } else {
                      tileCls = "bg-slate-50/40 hover:bg-blue-50/60 dark:bg-slate-900/20";
                      badge = (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Not logged
                        </span>
                      );
                    }

                    return (
                      <button
                        key={c.dateKey}
                        type="button"
                        onClick={() => {
                          setAnchorDate(c.date);
                          setActiveTab("week");
                        }}
                        title={`Click to open ${c.dateKey} in Weekly Entry`}
                        className={`flex min-h-[82px] cursor-pointer flex-col items-start justify-between p-2.5 text-left transition-colors ${tileCls}`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-slate-200">
                            {c.dayNum}
                          </span>
                          {hasFlag && c.isCurrentMonth && (
                            <span
                              title="Needs clarification"
                              className="h-2 w-2 rounded-full bg-amber-500"
                            />
                          )}
                        </div>
                        <div className="mt-2">{badge}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/40">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                      Saved
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                      Leave
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                      Half Day
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
                      Not logged
                    </span>
                  </div>
                  <span>Click any day to jump to that week&apos;s entry row</span>
                </div>
              </div>
            );
          })() : (
            /* Clean Monthly Log Tab */
            <div className="overflow-x-auto">
              {myMonthEntries.length === 0 ? (
                <p className="px-5 py-12 text-center text-xs text-slate-400">
                  No entries saved yet for {monthName}.
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
                      <th className="px-5 py-2.5">Date</th>
                      <th className="px-3 py-2.5">Type</th>
                      <th className="px-3 py-2.5">Start – End</th>
                      <th className="px-3 py-2.5">Break</th>
                      <th className="px-3 py-2.5 text-right">Net Hours</th>
                      <th className="px-5 py-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myMonthEntries.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="px-5 py-2.5 font-mono font-semibold">{r.date}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-[5px] border px-2 py-0.5 text-[10px] font-semibold ${
                              TYPE_STYLE[r.entryType] || TYPE_STYLE.Work
                            }`}
                          >
                            {r.entryType}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                          {r.entryType === "Leave"
                            ? "Leave"
                            : `${r.startTime} – ${r.endTime}`}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-500">
                          {r.breakMinutes}m
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-[#2563eb]">
                          {formatDuration(r.netHours)}
                        </td>
                        <td className="px-5 py-2.5 text-slate-500 dark:text-slate-400">
                          {r.notes || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
