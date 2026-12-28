"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Download,
  History,
  Play,
  Plus,
  Printer,
  Search,
  Square,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { Input } from "@/components/ui/Input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/Sheet";
import { useLocalStorage } from "@/lib/storage";
import {
  PUNCH_EMPLOYEES,
  REPORT_METADATA,
  STORAGE_KEYS,
  buildPunchTimeRecords,
  detectPunchAnomalies,
  parseUploadedPunchRows,
} from "@/lib/punchReportData";
import {
  RECONCILIATION_TOLERANCE_MINUTES,
  SELF_STORAGE_KEY,
  buildInitialSelfEntries,
} from "@/lib/reconciliation";

const STORAGE_EMPLOYEES = STORAGE_KEYS.EMPLOYEES;
const STORAGE_RECORDS = STORAGE_KEYS.RECORDS;
const STORAGE_TIMER = STORAGE_KEYS.TIMER;

const HOUR_START = 6; // 06:00
const HOUR_END = 22; // 22:00
const TOTAL_HOURS = HOUR_END - HOUR_START; // 16 hours
const HOUR_HEIGHT = 52; // px per hour
const SNAP_MINUTES = 30;

const ENTRY_TYPES = ["Work", "WFH", "Half Day", "Leave"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// CompanyAI restrained block colors (Mint / Lime / Amber / Red)
const BLOCK_STYLE = {
  Work: {
    bg: "bg-[var(--status-approved-bg)]",
    border: "border-[var(--status-approved-border)] border-l-[3px] border-l-[var(--secondary-text)]",
    text: "text-[var(--status-approved-text)]",
  },
  WFH: {
    bg: "bg-[var(--status-submitted-bg)]",
    border: "border-[var(--status-submitted-border)] border-l-[3px] border-l-[var(--primary-text)]",
    text: "text-[var(--status-submitted-text)]",
  },
  "Half Day": {
    bg: "bg-[var(--status-pending-bg)]",
    border: "border-[var(--status-pending-border)] border-l-[3px] border-l-[var(--status-pending-text)]",
    text: "text-[var(--status-pending-text)]",
  },
  Leave: {
    bg: "bg-[var(--status-rejected-bg)]",
    border: "border-[var(--status-rejected-border)] border-l-[3px] border-l-[var(--status-rejected-text)]",
    text: "text-[var(--status-rejected-text)]",
  },
};

function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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

function parseMins(t) {
  if (!t || typeof t !== "string" || !t.includes(":")) return null;
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function minsToHHMM(totalMins) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function formatTimer(secs) {
  const s = Math.max(0, Math.floor(Number(secs) || 0));
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

function calcShift(startTime, endTime, breakMinutes = 0, dailyCap = 8, entryType = "Work") {
  if (entryType === "Leave") {
    return { valid: true, netHours: 0, regularHours: 0, overtimeHours: 0, error: "" };
  }
  const s = parseMins(startTime);
  const e = parseMins(endTime);
  if (s === null || e === null) {
    return { valid: false, netHours: 0, regularHours: 0, overtimeHours: 0, error: "Invalid time." };
  }
  let gross = e - s;
  if (gross <= 0) {
    if (e < s) gross = e + 1440 - s;
    else return { valid: false, netHours: 0, regularHours: 0, overtimeHours: 0, error: "End time must differ from start time." };
  }
  const brk = Math.max(0, Number(breakMinutes) || 0);
  if (brk >= gross) {
    return { valid: false, netHours: 0, regularHours: 0, overtimeHours: 0, error: "Break must be shorter than block." };
  }
  const netHours = Number(((gross - brk) / 60).toFixed(2));
  const regularHours = Number(Math.min(dailyCap, netHours).toFixed(2));
  const overtimeHours = Number(Math.max(0, netHours - dailyCap).toFixed(2));
  return { valid: true, netHours, regularHours, overtimeHours, error: "" };
}

function getWeekDays(anchor) {
  const dt = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  const dow = dt.getDay();
  const diff = dow === 0 ? -6 : 1 - dow; // Monday start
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
      shortLabel: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      isToday: key === todayKey,
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    };
  });
}

function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const todayKey = toDateKey(new Date());
  const weeks = [];
  for (let w = 0; w < 6; w += 1) {
    const row = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
      const key = toDateKey(dt);
      row.push({
        date: dt,
        dateKey: key,
        dayNum: dt.getDate(),
        isCurrentMonth: dt.getMonth() === month,
        isWeekend: dt.getDay() === 0 || dt.getDay() === 6,
        isToday: key === todayKey,
      });
    }
    if (w === 5 && row.every((c) => !c.isCurrentMonth)) break;
    weeks.push(row);
  }
  return weeks;
}

export default function MyTimesheetView() {
  const [employees, setEmployees, empLoaded] = useLocalStorage(
    STORAGE_EMPLOYEES,
    null
  );
  const [records, setRecords, recLoaded] = useLocalStorage(
    STORAGE_RECORDS,
    null
  );
  const [selfEntries, setSelfEntries, selfLoaded] = useLocalStorage(
    SELF_STORAGE_KEY,
    null
  );
  const [selfDraftStart, setSelfDraftStart] = useState("09:00");
  const [selfDraftEnd, setSelfDraftEnd] = useState("18:00");
  const [selfDraftBreak, setSelfDraftBreak] = useState("60");
  const [selfDraftNotes, setSelfDraftNotes] = useState("");
  const [timerState, setTimerState] = useLocalStorage(STORAGE_TIMER, {
    running: false,
    startedAt: null,
    task: "",
    entryType: "Work",
    billable: true,
  });

  const hydrated = empLoaded && recLoaded;
  const quickInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [selectedEmpId, setSelectedEmpId] = useState(REPORT_METADATA.defaultEmployeeId);
  const [viewMode, setViewMode] = useState("week"); // "week" (Toggl) | "month"
  const [anchorDate, setAnchorDate] = useState(() => new Date(2026, 10, 23));
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [toast, setToast] = useState("");

  // Drag-to-track state
  const [dragState, setDragState] = useState(null); // { dateKey, startMins, endMins }

  // Entry / History Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState("entry"); // "entry" | "history"
  const [editingId, setEditingId] = useState(null);
  const [formDate, setFormDate] = useState(toDateKey(new Date()));
  const [formType, setFormType] = useState("Work");
  const [formStart, setFormStart] = useState("09:00");
  const [formEnd, setFormEnd] = useState("10:30");
  const [formBreak, setFormBreak] = useState("0");
  const [formBillable, setFormBillable] = useState(true);
  const [formTask, setFormTask] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formError, setFormError] = useState("");

  // History filter
  const [historySearch, setHistorySearch] = useState("");
  const [historyType, setHistoryType] = useState("All");
  const [historyManualOnly, setHistoryManualOnly] = useState(false);

  // Add Employee dialog
  const [addEmpOpen, setAddEmpOpen] = useState(false);
  const [newEmpName, setNewEmpName] = useState("");
  const [newEmpId, setNewEmpId] = useState("");
  const [newEmpClient, setNewEmpClient] = useState("Costaff Global");
  const [newEmpProject, setNewEmpProject] = useState("General");
  const [newEmpLocation, setNewEmpLocation] = useState("");

  // #5 Missing / No-Punch Quick Action Dialog
  const [quickActionTarget, setQuickActionTarget] = useState(null); // { emp, dateKey }

  const openQuickAction = (emp, dateKey) => {
    setQuickActionTarget({ emp, dateKey });
  };

  const handleQuickMarkStatus = (statusType) => {
    if (!quickActionTarget) return;
    const { emp, dateKey } = quickActionTarget;
    if (statusType === "custom") {
      setSelectedEmpId(emp.id);
      setQuickActionTarget(null);
      openNewBlock(dateKey);
      return;
    }
    const isLeave = statusType === "Leave";
    const payload = {
      id: `QA-${emp.id}-${dateKey}-${Date.now()}`,
      employeeId: emp.id,
      date: dateKey,
      entryType: isLeave ? "Leave" : "Work",
      startTime: isLeave ? "—" : "09:00",
      endTime: isLeave ? "—" : "18:00",
      firstPunch: isLeave ? "—" : "09:00:00",
      lastPunch: isLeave ? "—" : "18:00:00",
      breakMinutes: isLeave ? 0 : 60,
      netHours: isLeave ? 0 : 8,
      regularHours: isLeave ? 0 : 8,
      overtimeHours: 0,
      billable: !isLeave,
      task: isLeave ? "Leave (Marked)" : "09:00:00 – 18:00:00",
      notes: isLeave
        ? "Marked as Leave via quick action."
        : "Marked Present via quick action.",
    };
    setRecords((prev) => [...(Array.isArray(prev) ? prev : []), payload]);
    setQuickActionTarget(null);
    flash(
      isLeave
        ? `Marked ${emp.name} on Leave for ${dateKey}.`
        : `Marked ${emp.name} Present (8h) on ${dateKey}.`
    );
  };

  // Seed synthetic punch data and initial self-entries after localStorage hydrates
  useEffect(() => {
    if (!empLoaded || !recLoaded || !selfLoaded) return;
    if (employees === null) setEmployees(PUNCH_EMPLOYEES);
    if (records === null) {
      const seeded = buildPunchTimeRecords();
      setRecords(seeded);
      if (selfEntries === null) {
        setSelfEntries(buildInitialSelfEntries(seeded));
      }
      return;
    }
    if (selfEntries === null) {
      setSelfEntries(buildInitialSelfEntries(records));
    }
  }, [empLoaded, recLoaded, selfLoaded, employees, records, selfEntries, setEmployees, setRecords, setSelfEntries]);

  const safeSelfEntries = useMemo(
    () => (Array.isArray(selfEntries) ? selfEntries : []),
    [selfEntries]
  );

  // Sync employee self-entry draft whenever drawer opens for a date
  useEffect(() => {
    if (!drawerOpen || !editingId) return;
    const activeRec = (Array.isArray(records) ? records : []).find(
      (r) => r.id === editingId
    );
    if (!activeRec) return;
    const existingSelf = safeSelfEntries.find(
      (s) => s.employeeId === activeRec.employeeId && s.date === activeRec.date
    );
    setSelfDraftStart(existingSelf?.startTime || activeRec.startTime || "09:00");
    setSelfDraftEnd(existingSelf?.endTime || activeRec.endTime || "18:00");
    setSelfDraftBreak(String(existingSelf?.breakMinutes ?? activeRec.breakMinutes ?? 60));
    setSelfDraftNotes(existingSelf?.notes || "");
  }, [drawerOpen, editingId, records, safeSelfEntries]);

  // Live ticker for Toggl timer + current-time indicator line
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? "" : p)), 2800);
  };

  const safeEmployees = useMemo(
    () => (Array.isArray(employees) && employees.length > 0 ? employees : PUNCH_EMPLOYEES),
    [employees]
  );
  const safeRecords = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records]
  );
  const selectedEmployee =
    safeEmployees.find((e) => e.id === selectedEmpId) || safeEmployees[0];

  const empAllRecords = useMemo(
    () =>
      safeRecords
        .filter((r) => r.employeeId === selectedEmployee.id)
        .sort((a, b) => b.date.localeCompare(a.date) || (b.startTime || "").localeCompare(a.startTime || "")),
    [safeRecords, selectedEmployee.id]
  );

  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const monthWeeks = useMemo(
    () => buildMonthGrid(anchorDate.getFullYear(), anchorDate.getMonth()),
    [anchorDate]
  );

  const weekKeySet = useMemo(() => new Set(weekDays.map((d) => d.dateKey)), [weekDays]);
  const weekRecords = useMemo(
    () => empAllRecords.filter((r) => weekKeySet.has(r.date)),
    [empAllRecords, weekKeySet]
  );

  const weekTotal = Number(
    weekRecords.reduce((s, r) => s + (Number(r.netHours) || 0), 0).toFixed(1)
  );
  const weekBillable = Number(
    weekRecords
      .filter((r) => r.billable)
      .reduce((s, r) => s + (Number(r.netHours) || 0), 0)
      .toFixed(1)
  );

  const monthPrefix = `${anchorDate.getFullYear()}-${String(anchorDate.getMonth() + 1).padStart(2, "0")}-`;
  const monthRecords = useMemo(
    () => empAllRecords.filter((r) => r.date.startsWith(monthPrefix)),
    [empAllRecords, monthPrefix]
  );
  const monthTotal = Number(
    monthRecords.reduce((s, r) => s + (Number(r.netHours) || 0), 0).toFixed(1)
  );
  const monthBillable = Number(
    monthRecords
      .filter((r) => r.billable)
      .reduce((s, r) => s + (Number(r.netHours) || 0), 0)
      .toFixed(1)
  );
  const monthOt = Number(
    monthRecords.reduce((s, r) => s + (Number(r.overtimeHours) || 0), 0).toFixed(1)
  );
  const monthLoggedDays = useMemo(
    () => new Set(monthRecords.map((r) => r.date)).size,
    [monthRecords]
  );
  const monthAvgHours =
    monthLoggedDays > 0 ? Number((monthTotal / monthLoggedDays).toFixed(1)) : 0;
  const monthAbsentWeekdays = useMemo(() => {
    const loggedDates = new Set(monthRecords.map((r) => r.date));
    return monthWeeks
      .flat()
      .filter((c) => {
        if (!c.isCurrentMonth) return false;
        const dow = c.date.getDay();
        if (dow === 0 || dow === 6) return false; // skip Sun/Sat
        return !loggedDates.has(c.dateKey);
      }).length;
  }, [monthWeeks, monthRecords]);
    // Attendance Summary Scorecard for the active employee & month
  const monthScorecard = useMemo(() => {
    // 1. Count Mon–Fri working days in the active month
    const workingDays = monthWeeks
      .flat()
      .filter((c) => {
        if (!c.isCurrentMonth) return false;
        const dow = c.date.getDay();
        return dow !== 0 && dow !== 6;
      }).length;

    // 2. Count statuses from the employee's records this month
    const leaveDays = monthRecords.filter((r) => r.entryType === "Leave").length;
    const halfDays = monthRecords.filter((r) => r.entryType === "Half Day").length;
    const presentDays = monthRecords.filter((r) => r.entryType !== "Leave").length;
    const lateDays = monthRecords.filter((r) =>
      detectPunchAnomalies(r).some((f) => f.code === "LATE")
    ).length;
    const anomalyDays = monthRecords.filter((r) =>
      detectPunchAnomalies(r).some((f) => f.code === "ANOMALY")
    ).length;

    // 3. Attendance % (capped at 100% in case someone works Saturdays)
    const attendancePct =
      workingDays > 0
        ? Math.min(100, Math.round((presentDays / workingDays) * 100))
        : 0;

    return {
      workingDays,
      presentDays,
      absentDays: monthAbsentWeekdays,
      lateDays,
      halfDays,
      leaveDays,
      anomalyDays,
      attendancePct,
    };
  }, [monthWeeks, monthRecords, monthAbsentWeekdays]);



  const [monthTypeFilter, setMonthTypeFilter] = useState("All");
  const [quickStart, setQuickStart] = useState("09:00");
  const [quickEnd, setQuickEnd] = useState("18:00");

  const handleQuickLog = (e) => {
    if (e) e.preventDefault();
    const taskText = (timerState?.task || "").trim() || `${selectedEmployee.client} • Daily log`;
    const entryType = timerState?.entryType || "Work";
    const calc = calcShift(quickStart, quickEnd, 60, selectedEmployee.dailyCap || 8, entryType);
    if (!calc.valid) {
      flash(calc.error);
      return;
    }
    const targetDate = toDateKey(anchorDate);
    const entry = {
      id: `QUICK-${selectedEmployee.id}-${Date.now()}`,
      employeeId: selectedEmployee.id,
      date: targetDate,
      entryType,
      startTime: quickStart,
      endTime: quickEnd,
      breakMinutes: 60,
      netHours: calc.netHours,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      billable: true,
      task: taskText,
      notes: `Quick logged (${quickStart}–${quickEnd})`,
    };
    setRecords((prev) => [...(Array.isArray(prev) ? prev : []), entry]);
    setTimerState((prev) => ({ ...(prev || {}), task: "" }));
    flash(`Logged ${calc.netHours}h on ${targetDate}.`);
  };

  // Per-employee anomaly count for the active month (used on Quick-Switch pills)
  const anomalyCountByEmp = useMemo(() => {
    const map = new Map();
    safeRecords.forEach((r) => {
      if (!r.date.startsWith(monthPrefix)) return;
      const flags = detectPunchAnomalies(r);
      if (flags.length > 0) {
        map.set(r.employeeId, (map.get(r.employeeId) || 0) + 1);
      }
    });
    return map;
  }, [safeRecords, monthPrefix]);

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const firstSheetName = wb.SheetNames[0];
      if (!firstSheetName) {
        flash("No worksheet found in uploaded file.");
        return;
      }
      const matrix = XLSX.utils.sheet_to_json(wb.Sheets[firstSheetName], {
        header: 1,
        defval: "",
      });
      const result = parseUploadedPunchRows(matrix);
      if (result.error) {
        flash(result.error);
        return;
      }
      setEmployees(result.employees);
      setRecords(result.records);
      if (result.employees.length > 0) {
        setSelectedEmpId(result.employees[0].id);
      }
      if (result.summary.firstDate) {
        const [y, m, d] = result.summary.firstDate.split("-").map(Number);
        setAnchorDate(new Date(y, m - 1, d));
      }
      flash(
        `Imported ${result.summary.rowCount} punch records for ${result.summary.empCount} employee(s) (${result.summary.firstDate} to ${result.summary.lastDate}).`
      );
    } catch {
      flash("Could not read file. Upload a valid .xlsx, .xls, or .csv punch report.");
    }
  };

  const elapsedSecs =
    timerState?.running && timerState?.startedAt
      ? Math.max(0, Math.floor((nowTick - timerState.startedAt) / 1000))
      : 0;

  const liveCalc = calcShift(
    formStart,
    formEnd,
    formBreak,
    selectedEmployee.dailyCap || 8,
    formType
  );

  // Global keyboard shortcuts (T = today, N = focus quick input, Alt+Arrows = prev/next)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "Escape") {
        setDragState(null);
        setDrawerOpen(false);
      } else if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        setAnchorDate((prev) =>
          viewMode === "week"
            ? new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() - 7)
            : new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
        );
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        setAnchorDate((prev) =>
          viewMode === "week"
            ? new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 7)
            : new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
        );
      } else if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "t" && !drawerOpen) {
        e.preventDefault();
        setAnchorDate(new Date());
      } else if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "n" && !drawerOpen) {
        e.preventDefault();
        quickInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, drawerOpen]);

  // Complete drag-to-track when mouse releases anywhere
  useEffect(() => {
    if (!dragState) return undefined;
    const onMouseUp = () => {
      const start = Math.min(dragState.startMins, dragState.endMins);
      const end = Math.max(
        start + SNAP_MINUTES,
        Math.max(dragState.startMins, dragState.endMins)
      );
      setEditingId(null);
      setFormDate(dragState.dateKey);
      setFormStart(minsToHHMM(start));
      setFormEnd(minsToHHMM(Math.min(HOUR_END * 60, end)));
      setFormBreak("0");
      setFormType("Work");
      setFormBillable(true);
      setFormTask("");
      setFormNotes("");
      setFormError("");
      setDrawerTab("entry");
      setDrawerOpen(true);
      setDragState(null);
    };
    window.addEventListener("mouseup", onMouseUp);
    return () => window.removeEventListener("mouseup", onMouseUp);
  }, [dragState]);

  const yToSnappedMins = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const rawMins = HOUR_START * 60 + (offsetY / HOUR_HEIGHT) * 60;
    const snapped = Math.round(rawMins / SNAP_MINUTES) * SNAP_MINUTES;
    return Math.max(HOUR_START * 60, Math.min(HOUR_END * 60, snapped));
  };

  const handleToggleTimer = () => {
    if (!timerState?.running) {
      setTimerState({
        ...(timerState || {}),
        running: true,
        startedAt: Date.now(),
      });
      flash("Timer started.");
    } else {
      const startDt = new Date(timerState.startedAt || Date.now());
      const endDt = new Date();
      const sMins = startDt.getHours() * 60 + startDt.getMinutes();
      const eMins = Math.max(sMins + 15, endDt.getHours() * 60 + endDt.getMinutes());
      const sStr = minsToHHMM(sMins);
      const eStr = minsToHHMM(eMins);
      const calc = calcShift(sStr, eStr, 0, selectedEmployee.dailyCap, timerState.entryType || "Work");
      const entry = {
        id: `TOG-TMR-${Date.now()}`,
        employeeId: selectedEmployee.id,
        date: toDateKey(startDt),
        entryType: timerState.entryType || "Work",
        startTime: sStr,
        endTime: eStr,
        breakMinutes: 0,
        netHours: calc.netHours,
        regularHours: calc.regularHours,
        overtimeHours: calc.overtimeHours,
        billable: Boolean(timerState.billable),
        task: (timerState.task || "").trim() || "Tracked client session",
        notes: `Captured via live timer • ${selectedEmployee.client}`,
      };
      setRecords((prev) => [...(Array.isArray(prev) ? prev : []), entry]);
      setTimerState({
        running: false,
        startedAt: null,
        task: "",
        entryType: "Work",
        billable: true,
      });
      flash(`Saved ${entry.netHours}h block (${sStr}–${eStr}) to calendar.`);
    }
  };

  const openEditBlock = (rec) => {
    setEditingId(rec.id);
    setFormDate(rec.date);
    setFormType(rec.entryType || "Work");
    setFormStart(rec.startTime === "—" ? "09:00" : rec.startTime);
    setFormEnd(rec.endTime === "—" ? "18:00" : rec.endTime);
    setFormBreak(String(rec.breakMinutes || 0));
    setFormBillable(Boolean(rec.billable));
    setFormTask(rec.task || "");
    setFormNotes(rec.notes || "");
    setFormError("");
    setDrawerTab("entry");
    setDrawerOpen(true);
  };

  const openNewBlock = (dateKey) => {
    setEditingId(null);
    setFormDate(dateKey || toDateKey(new Date()));
    setFormType("Work");
    setFormStart("09:00");
    setFormEnd("11:00");
    setFormBreak("0");
    setFormBillable(true);
    setFormTask("");
    setFormNotes("");
    setFormError("");
    setDrawerTab("entry");
    setDrawerOpen(true);
  };

  const handleSaveBlock = (e) => {
    e.preventDefault();
    if (!liveCalc.valid) {
      setFormError(liveCalc.error);
      return;
    }
    if (!formTask.trim()) {
      setFormError("Enter a task or work description.");
      return;
    }
    const payload = {
      id: editingId || `TOG-${selectedEmployee.id}-${Date.now()}`,
      employeeId: selectedEmployee.id,
      date: formDate,
      entryType: formType,
      startTime: formType === "Leave" ? "—" : formStart,
      endTime: formType === "Leave" ? "—" : formEnd,
      breakMinutes: formType === "Leave" ? 0 : Number(formBreak) || 0,
      netHours: liveCalc.netHours,
      regularHours: liveCalc.regularHours,
      overtimeHours: liveCalc.overtimeHours,
      billable: formType === "Leave" ? false : formBillable,
      task: formTask.trim(),
      notes: formNotes.trim(),
    };
    setRecords((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      return editingId
        ? list.map((r) => (r.id === editingId ? payload : r))
        : [...list, payload];
    });
    flash(editingId ? "Time block updated." : "Time block added to calendar.");
    setDrawerOpen(false);
  };

  const handleDeleteBlock = (id) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).filter((r) => r.id !== id)
    );
    setDrawerOpen(false);
    flash("Time block deleted.");
  };

  const handleAddEmployee = (e) => {
    e.preventDefault();
    if (!newEmpName.trim() || !newEmpId.trim()) return;
    const emp = {
      id: newEmpId.trim().toUpperCase(),
      name: newEmpName.trim(),
      role: "Deployed Consultant",
      client: newEmpClient.trim() || "Capgemini",
      project: newEmpProject.trim() || "General",
      location: newEmpLocation.trim() || "Bengaluru",
      shiftStart: "09:00",
      shiftEnd: "18:00",
      breakMinutes: 60,
      dailyCap: 8,
    };
    setEmployees((prev) => [...(Array.isArray(prev) ? prev : PUNCH_EMPLOYEES), emp]);
    setSelectedEmpId(emp.id);
    setAddEmpOpen(false);
    setNewEmpName("");
    setNewEmpId("");
    flash(`Added employee ${emp.name}.`);
  };

  const handleExportCsv = () => {
    const headers = ["Date", "Employee ID", "Name", "Type", "Start", "End", "Net Hrs", "Billable", "Task", "Notes"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(","),
      ...empAllRecords.map((r) =>
        [r.date, selectedEmployee.id, selectedEmployee.name, r.entryType, r.startTime, r.endTime, r.netHours, r.billable ? "Yes" : "No", r.task, r.notes]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedEmployee.id}-toggl-timesheet.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flash(`Exported ${empAllRecords.length} record(s).`);
  };

  // Step 3: Export Payroll Summary CSV for ALL employees in the active month
  const handleExportPayrollCsv = () => {
    const workingDays = monthWeeks
      .flat()
      .filter((c) => {
        if (!c.isCurrentMonth) return false;
        const dow = c.date.getDay();
        return dow !== 0 && dow !== 6;
      }).length;

    const headers = [
      "Employee ID",
      "Employee Name",
      "Month",
      "Working Days",
      "Present Days",
      "Absent Days",
      "Late Days",
      "Half Days",
      "Leave Days",
      "Anomalies",
      "Total Hours",
      "Avg Hours/Day",
      "Attendance %",
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const monthLabel = anchorDate.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });

    const rows = safeEmployees.map((emp) => {
      const empMonthRecs = safeRecords.filter(
        (r) => r.employeeId === emp.id && r.date.startsWith(monthPrefix)
      );
      const loggedDates = new Set(empMonthRecs.map((r) => r.date));
      const absentDays = monthWeeks
        .flat()
        .filter((c) => {
          if (!c.isCurrentMonth) return false;
          const dow = c.date.getDay();
          return dow !== 0 && dow !== 6 && !loggedDates.has(c.dateKey);
        }).length;
      const leaveDays = empMonthRecs.filter((r) => r.entryType === "Leave").length;
      const halfDays = empMonthRecs.filter((r) => r.entryType === "Half Day").length;
      const presentDays = empMonthRecs.filter((r) => r.entryType !== "Leave").length;
      const lateDays = empMonthRecs.filter((r) =>
        detectPunchAnomalies(r).some((f) => f.code === "LATE")
      ).length;
      const anomalyDays = empMonthRecs.filter((r) =>
        detectPunchAnomalies(r).some((f) => f.code === "ANOMALY")
      ).length;
      const totalHrs = Number(
        empMonthRecs.reduce((s, r) => s + (Number(r.netHours) || 0), 0).toFixed(2)
      );
      const avgHrs = presentDays > 0 ? Number((totalHrs / presentDays).toFixed(1)) : 0;
      const attPct =
        workingDays > 0 ? Math.min(100, Math.round((presentDays / workingDays) * 100)) : 0;

      return [
        emp.id,
        emp.name,
        monthLabel,
        workingDays,
        presentDays,
        absentDays,
        lateDays,
        halfDays,
        leaveDays,
        anomalyDays,
        totalHrs,
        avgHrs,
        `${attPct}%`,
      ]
        .map(esc)
        .join(",");
    });

    const blob = new Blob([[headers.map(esc).join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `costaff-payroll-summary-${monthPrefix.slice(0, 7)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flash(`Exported payroll summary for ${safeEmployees.length} employees (${monthLabel}).`);
  };

  // Printable / PDF Monthly Attendance Report for the active employee & month
  const handlePrintMonthlyReport = () => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = anchorDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
    const byDate = new Map(monthRecords.map((r) => [r.date, r]));
    const escHtml = (v) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const rowsHtml = Array.from({ length: daysInMonth }, (_, i) => {
      const dt = new Date(year, month, i + 1);
      const dateKey = toDateKey(dt);
      const dayName = dt.toLocaleDateString("en-US", { weekday: "short" });
      const isSunday = dt.getDay() === 0;
      const isSaturday = dt.getDay() === 6;
      const rec = byDate.get(dateKey);

      let first = "—";
      let last = "—";
      let brk = "—";
      let net = "—";
      let ot = "—";
      let statusLabel = "Absent";
      let statusColor = "#b91c1c";
      let statusBg = "#fef2f2";
      let remarks = "";

      if (rec) {
        const flags = detectPunchAnomalies(rec);
        first = rec.firstPunch || rec.startTime || "—";
        last = rec.lastPunch || rec.endTime || "—";
        brk = rec.breakMinutes > 0 ? `${rec.breakMinutes}m` : "0m";
        net = `${Number(rec.netHours || 0).toFixed(2)}h`;
        ot = Number(rec.overtimeHours || 0) > 0 ? `${Number(rec.overtimeHours).toFixed(2)}h` : "—";
        if (rec.entryType === "Leave") {
          statusLabel = "Leave";
          statusColor = "#be123c";
          statusBg = "#fff1f2";
        } else if (flags.some((f) => f.severity === "danger")) {
          statusLabel = "Anomaly";
          statusColor = "#991b1b";
          statusBg = "#fee2e2";
          remarks = flags.map((f) => f.reason).join("; ");
        } else if (rec.entryType === "Half Day") {
          statusLabel = "Half Day";
          statusColor = "#9a3412";
          statusBg = "#ffedd5";
          remarks = flags.map((f) => f.reason).join("; ");
        } else if (flags.length > 0) {
          statusLabel = flags.map((f) => f.label).join(" / ");
          statusColor = "#92400e";
          statusBg = "#fef3c7";
          remarks = flags.map((f) => f.reason).join("; ");
        } else {
          statusLabel = "Present";
          statusColor = "#065f46";
          statusBg = "#ecfdf5";
        }
      } else if (isSunday) {
        statusLabel = "Weekly Off";
        statusColor = "#64748b";
        statusBg = "#f8fafc";
      } else if (isSaturday) {
        statusLabel = "—";
        statusColor = "#94a3b8";
        statusBg = "#ffffff";
      }

      return `
        <tr style="${isSunday ? "background:#f8fafc;" : ""}">
          <td>${dateKey}</td>
          <td>${dayName}</td>
          <td class="mono">${escHtml(first)}</td>
          <td class="mono">${escHtml(last)}</td>
          <td class="mono">${escHtml(brk)}</td>
          <td class="mono bold">${escHtml(net)}</td>
          <td class="mono">${escHtml(ot)}</td>
          <td><span class="badge" style="color:${statusColor};background:${statusBg};border-color:${statusColor}33">${escHtml(statusLabel)}</span></td>
          <td class="muted">${escHtml(remarks)}</td>
        </tr>
      `;
    }).join("");

    const preparedAt = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(selectedEmployee.name)} - Attendance Report (${escHtml(monthLabel)})</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 24px; font-size: 11px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1d4ed8; padding-bottom: 12px; margin-bottom: 16px; }
    .brand { font-size: 18px; font-weight: 800; color: #1d4ed8; letter-spacing: -0.02em; }
    .sub { color: #475569; font-size: 11px; margin-top: 2px; }
    .meta { text-align: right; color: #475569; font-size: 10.5px; }
    .profile { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; }
    .profile div span { display: block; font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.04em; }
    .profile div strong { font-size: 11.5px; color: #0f172a; }
    .kpis { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-bottom: 14px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 8px; text-align: center; }
    .kpi span { display: block; font-size: 8.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi strong { font-size: 13px; font-family: ui-monospace, SFMono-Regular, monospace; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th { background: #eff6ff; color: #1e3a8a; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.03em; padding: 6px 8px; border: 1px solid #cbd5e1; text-align: left; }
    td { padding: 4.5px 8px; border: 1px solid #e2e8f0; font-size: 10.5px; }
    .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-variant-numeric: tabular-nums; }
    .bold { font-weight: 700; }
    .muted { color: #64748b; font-size: 9.5px; }
    .badge { display: inline-block; padding: 1.5px 6px; border-radius: 4px; border: 1px solid; font-size: 9.5px; font-weight: 700; white-space: nowrap; }
    .totals td { background: #f1f5f9; font-weight: 700; border-top: 2px solid #94a3b8; }
    .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 36px; padding-top: 8px; }
    .sig { border-top: 1px solid #64748b; padding-top: 6px; text-align: center; font-size: 10px; color: #475569; }
    @media print {
      body { padding: 10mm; }
      @page { size: A4 portrait; margin: 8mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Costaff Global Pvt Ltd</div>
      <div class="sub">Monthly Attendance &amp; First/Last Punch Report — ${escHtml(monthLabel)}</div>
    </div>
    <div class="meta">
      <div><strong>Workora HRMS</strong></div>
      <div>Generated: ${escHtml(preparedAt)}</div>
    </div>
  </div>

  <div class="profile">
    <div><span>Employee Name</span><strong>${escHtml(selectedEmployee.name)}</strong></div>
    <div><span>Employee ID</span><strong class="mono">${escHtml(selectedEmployee.id)}</strong></div>
    <div><span>Department</span><strong>${escHtml(selectedEmployee.department || "Costaff Global Pvt Ltd")}</strong></div>
    <div><span>Period</span><strong>${escHtml(monthLabel)}</strong></div>
  </div>

  <div class="kpis">
    <div class="kpi"><span>Working Days</span><strong>${monthScorecard.workingDays}</strong></div>
    <div class="kpi"><span>Present</span><strong style="color:#047857">${monthScorecard.presentDays}</strong></div>
    <div class="kpi"><span>Absent</span><strong style="color:#b91c1c">${monthScorecard.absentDays}</strong></div>
    <div class="kpi"><span>Late</span><strong style="color:#b45309">${monthScorecard.lateDays}</strong></div>
    <div class="kpi"><span>Half Days</span><strong style="color:#c2410c">${monthScorecard.halfDays}</strong></div>
    <div class="kpi"><span>Total Hrs</span><strong style="color:#1d4ed8">${monthTotal}h</strong></div>
    <div class="kpi"><span>Attendance %</span><strong style="color:#1d4ed8">${monthScorecard.attendancePct}%</strong></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Day</th>
        <th>First Punch</th>
        <th>Last Punch</th>
        <th>Break</th>
        <th>Net Hrs</th>
        <th>OT</th>
        <th>Status</th>
        <th>Remarks</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr class="totals">
        <td colspan="5" style="text-align:right">Monthly Totals</td>
        <td class="mono">${monthTotal}h</td>
        <td class="mono">${monthOt}h</td>
        <td colspan="2">${monthLoggedDays} day(s) logged • Avg ${monthAvgHours}h/day</td>
      </tr>
    </tbody>
  </table>

  <div class="signatures">
    <div class="sig">Employee Signature</div>
    <div class="sig">Reporting Manager / HR Approval</div>
    <div class="sig">Date</div>
  </div>
</body>
</html>`;

    const win = window.open("", "_blank", "width=960,height=720");
    if (!win) {
      flash("Popup blocked — please allow popups to print or save as PDF.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return empAllRecords.filter((r) => {
      const isManual =
        !String(r.id || "").startsWith("PUNCH-") &&
        !String(r.id || "").startsWith("IMP-");
      if (historyManualOnly && !isManual) return false;
      if (historyType !== "All" && r.entryType !== historyType) return false;
      if (q && !`${r.date} ${r.task} ${r.notes} ${r.entryType}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [empAllRecords, historySearch, historyType, historyManualOnly]);

  // Current time indicator vertical offset
  const nowDate = new Date(nowTick);
  const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
  const nowLineTop =
    nowMins >= HOUR_START * 60 && nowMins <= HOUR_END * 60
      ? ((nowMins - HOUR_START * 60) / 60) * HOUR_HEIGHT
      : null;

  const hoursLabels = Array.from({ length: TOTAL_HOURS }, (_, i) => HOUR_START + i);
  const periodLabel =
    viewMode === "week"
      ? `${weekDays[0].shortLabel} – ${weekDays[6].shortLabel}, ${weekDays[6].date.getFullYear()}`
      : anchorDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)] ">
      {/* Clean Top Employee Selector Bar */}
      <div className="border-b border-[#bfdbfe]/80 bg-white/85 dark:border-[#334155] dark:bg-[#111827]/85">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 md:px-6">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--text-primary)]">
              Attendance &amp; Timesheets
            </span>
            <span>•</span>
            <span>{safeEmployees.length} employees</span>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Select employee"
                className="group inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#c7d2fe] bg-white px-2.5 pr-3 text-left shadow-[var(--shadow-xs)] transition-all hover:border-[var(--primary)] hover:shadow-[var(--shadow-sm)] focus:border-[var(--primary)] focus:outline-none dark:border-[#334155] dark:bg-[#1e293b]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[10px] font-bold text-white shadow-[var(--shadow-xs)]">
                  {getInitials(selectedEmployee.name)}
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="max-w-[180px] truncate text-xs font-semibold text-[var(--text-primary)]">
                    {selectedEmployee.name}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    ID: {selectedEmployee.id}
                  </span>
                </span>
                <ChevronDown className="ml-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-data-[state=open]:rotate-180" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="max-h-[340px] w-72 overflow-y-auto rounded-[12px] border border-[#c7d2fe]/80 bg-white/95 p-1.5 shadow-xl dark:border-[#334155] dark:bg-[#1e293b]/95"
            >
              <DropdownMenuLabel className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Switch Employee ({safeEmployees.length})
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="my-1" />
              {safeEmployees.map((emp) => {
                const active = emp.id === selectedEmployee.id;
                const anomCount = anomalyCountByEmp.get(emp.id) || 0;
                return (
                  <DropdownMenuItem
                    key={emp.id}
                    onSelect={() => setSelectedEmpId(emp.id)}
                    className={`my-0.5 flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 transition-colors ${
                      active
                        ? "bg-[var(--primary-soft)] text-[var(--primary-text)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        active
                          ? "bg-[var(--primary)] text-white"
                          : "bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {getInitials(emp.name)}
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="truncate text-xs font-semibold">
                        {emp.name}
                      </div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">
                        {emp.id}
                      </div>
                    </div>
                    {anomCount > 0 && (
                      <span
                        title={`${anomCount} late/early/anomaly day(s)`}
                        className="rounded-full bg-amber-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      >
                        {anomCount}
                      </span>
                    )}
                    {active && (
                      <Check className="h-4 w-4 shrink-0 text-[var(--primary-text)]" />
                    )}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] space-y-3 p-4 md:p-6">
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[8px] border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-approved-text)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Navigation & View Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <nav
              aria-label="Breadcrumb"
              className="mr-2 hidden items-center gap-1 text-xs text-[var(--text-muted)] lg:flex"
            >
              <Link href="/my-access" className="hover:text-[var(--text-primary)]">
                Time
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
            </nav>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setAnchorDate(new Date())}
            >
              Today
            </Button>
            <div className="inline-flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                aria-label="Previous period"
                onClick={() =>
                  setAnchorDate((p) =>
                    viewMode === "week"
                      ? new Date(p.getFullYear(), p.getMonth(), p.getDate() - 7)
                      : new Date(p.getFullYear(), p.getMonth() - 1, 1)
                  )
                }
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-l-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[155px] border-x border-[var(--border-subtle)] px-3 text-center text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                {periodLabel}
              </span>
              <button
                type="button"
                aria-label="Next period"
                onClick={() =>
                  setAnchorDate((p) =>
                    viewMode === "week"
                      ? new Date(p.getFullYear(), p.getMonth(), p.getDate() + 7)
                      : new Date(p.getFullYear(), p.getMonth() + 1, 1)
                  )
                }
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-r-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <span className="ml-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">
                {viewMode === "week" ? weekTotal : monthTotal}h
              </strong>{" "}
              total •{" "}
              <strong className="text-[var(--primary-text)]">
                {viewMode === "week" ? weekBillable : monthBillable}h
              </strong>{" "}
              billable
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Week / Month / Team Toggle */}
            <div className="inline-flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("week")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "week"
                    ? "bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <CalendarRange className="h-3.5 w-3.5" />
                <span>Week</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "month"
                    ? "bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Month</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("team")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "team"
                    ? "bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Team</span>
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDrawerTab("history");
                setDrawerOpen(true);
              }}
            >
              <History className="h-3.5 w-3.5" />
              <span>History</span>
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportFile}
              className="hidden"
              aria-label="Import Excel or CSV punch report"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              title="Upload Excel (.xlsx/.xls) or CSV First & Last Record report"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintMonthlyReport}
              title="Open print-ready monthly attendance report (Save as PDF or Print)"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAddEmpOpen(true)}>
              <UserPlus className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" onClick={() => openNewBlock(toDateKey(new Date()))}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </Button>
          </div>
        </div>

        {/* Attendance Summary Scorecard Strip */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {[
            { label: "Working Days", value: monthScorecard.workingDays, cls: "text-[var(--text-primary)]" },
            { label: "Present", value: monthScorecard.presentDays, cls: "text-emerald-600 dark:text-emerald-400" },
            { label: "Absent", value: monthScorecard.absentDays, cls: "text-rose-600 dark:text-rose-400" },
            { label: "Late", value: monthScorecard.lateDays, cls: "text-amber-600 dark:text-amber-400" },
            { label: "Half Days", value: monthScorecard.halfDays, cls: "text-orange-600 dark:text-orange-400" },
            { label: "Leave", value: monthScorecard.leaveDays, cls: "text-rose-500 dark:text-rose-300" },
            { label: "Attendance %", value: `${monthScorecard.attendancePct}%`, cls: "text-[var(--primary-text)]" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[10px] border border-[var(--border-subtle)] bg-white/90 px-3 py-2 shadow-[var(--shadow-xs)] dark:bg-[#1e293b]/90"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                {stat.label}
              </div>
              <div className={`mt-0.5 font-mono text-base font-bold tabular-nums ${stat.cls}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* #7 Quick-Switch Employee Pill Strip */}
        <div
          aria-label="Quick switch employee"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {safeEmployees.map((emp) => {
            const active = emp.id === selectedEmployee.id;
            const anomCount = anomalyCountByEmp.get(emp.id) || 0;
            const firstName = emp.name.split(" ")[0] || emp.name;
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => setSelectedEmpId(emp.id)}
                title={`${emp.name} (${emp.id})${anomCount > 0 ? ` • ${anomCount} late/early/anomaly day(s)` : ""}`}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                    : "border-[var(--border-subtle)] bg-white/90 text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--text-primary)] dark:bg-[#1e293b]/90"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--primary-soft)] text-[var(--primary-text)]"
                  }`}
                >
                  {getInitials(emp.name)}
                </span>
                <span className="max-w-[96px] truncate">{firstName}</span>
                {anomCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold leading-none ${
                      active
                        ? "bg-amber-300 text-slate-900"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {anomCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Subtle tip + shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>
            {viewMode === "team"
              ? "Click any cell to edit punch or quickly mark Present / Leave • Click an employee name to view their calendar."
              : viewMode === "month"
              ? "Click any day cell to add or edit • Click No punch for quick actions • Click any WK total to drill into that week."
              : "Click any day card or + button to add entries • Pick any date on the mini calendar to jump to that week."}
          </span>
          <span className="hidden sm:inline">
            <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 font-mono text-[10px]">T</kbd> Today •{" "}
            <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 font-mono text-[10px]">Alt+←/→</kbd>{" "}
            {viewMode === "month" ? "Prev/Next Month" : "Prev/Next Week"}
          </span>
        </div>

        {!hydrated ? (
          <div className="h-[460px] animate-pulse rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : (
          /* TL-APPROVED WEEKLY CARD CALENDAR (NO HOURLY AXIS, LEFT RAIL PRESERVED) */
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
            {/* Left Modern Rail: Mini Calendar + Employee Snapshot + Filters */}
            <aside className="flex flex-col gap-3">
              {/* Employee & Monthly Progress Card */}
              <div className="rounded-[12px] border border-[#c7d2fe] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] dark:border-[#3730a3]/60 ">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white shadow-[var(--shadow-xs)]">
                    {getInitials(selectedEmployee.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {selectedEmployee.name}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {selectedEmployee.client} • {selectedEmployee.id}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-center">
                  <div>
                    <div className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {monthTotal}h
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">Total</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold tabular-nums text-[var(--primary-text)]">
                      {monthLoggedDays}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">Days</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold tabular-nums text-[var(--status-pending-text)]">
                      {monthOt}h
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">OT</div>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[var(--text-muted)]">
                    <span>Monthly Billable</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {monthTotal > 0 ? Math.round((monthBillable / monthTotal) * 100) : 0}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                      style={{
                        width: `${
                          monthTotal > 0
                            ? Math.min(100, Math.round((monthBillable / monthTotal) * 100))
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Mini Month Navigator */}
              <div className="rounded-[12px] border border-[#c7d2fe]/70 bg-white/90 p-3.5 shadow-[var(--shadow-sm)] dark:border-[#334155] dark:bg-[#1e293b]/90">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {anchorDate.toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setAnchorDate(
                          (p) => new Date(p.getFullYear(), p.getMonth() - 1, 1)
                        )
                      }
                      className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setAnchorDate(
                          (p) => new Date(p.getFullYear(), p.getMonth() + 1, 1)
                        )
                      }
                      className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center text-[9.5px] font-semibold uppercase text-[var(--text-muted)]">
                  {["S", "M", "T", "W", "T", "F", "S"].map((lbl, i) => (
                    <span key={i} className="py-1">
                      {lbl}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {monthWeeks.flat().map((cell) => {
                    const dayRecs = empAllRecords.filter((r) => r.date === cell.dateKey);
                    const hasEntry = dayRecs.length > 0;
                    const hasDayOt = dayRecs.some((r) => Number(r.overtimeHours) > 0);
                    const isSelectedDate = cell.dateKey === toDateKey(anchorDate);
                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => {
                          setAnchorDate(cell.date);
                          if (hasEntry) {
                            openEditBlock(dayRecs[0]);
                          } else if (cell.date.getDay() !== 0) {
                            openQuickAction(selectedEmployee, cell.dateKey);
                          }
                        }}
                        title={
                          hasEntry
                            ? `${cell.dateKey}: ${dayRecs[0].firstPunch || dayRecs[0].startTime} – ${dayRecs[0].lastPunch || dayRecs[0].endTime} (${dayRecs[0].netHours}h)`
                            : cell.date.getDay() === 0
                            ? `${cell.dateKey}: Sunday Off`
                            : `${cell.dateKey}: No punch`
                        }
                        className={`relative mx-auto flex h-7 w-7 cursor-pointer flex-col items-center justify-center rounded-full text-[11px] font-medium tabular-nums transition-colors ${
                          isSelectedDate
                            ? "bg-[var(--primary)] font-bold text-white"
                            : cell.isToday
                            ? "ring-1 ring-[var(--primary)] font-bold text-[var(--primary-text)]"
                            : !cell.isCurrentMonth
                            ? "text-[var(--text-muted)]/40"
                            : "text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                        }`}
                      >
                        <span>{cell.dayNum}</span>
                        {hasEntry && !isSelectedDate && (
                          <span
                            className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                              hasDayOt ? "bg-amber-500" : "bg-[var(--primary)]"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter by Entry Type */}
              <div className="rounded-[12px] border border-[#c7d2fe]/70 bg-white/90 p-3.5 shadow-[var(--shadow-sm)] dark:border-[#334155] dark:bg-[#1e293b]/90">
                <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Calendars
                </div>
                <div className="space-y-1">
                  {["All", ...ENTRY_TYPES].map((t) => {
                    const active = monthTypeFilter === t;
                    const dotColor =
                      t === "Work"
                        ? "bg-[var(--secondary-text)]"
                        : t === "WFH"
                        ? "bg-[var(--primary)]"
                        : t === "Half Day"
                        ? "bg-[var(--status-pending-text)]"
                        : t === "Leave"
                        ? "bg-[var(--status-rejected-text)]"
                        : "bg-[var(--text-muted)]";
                    const count =
                      t === "All"
                        ? monthRecords.length
                        : monthRecords.filter((r) => r.entryType === t).length;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setMonthTypeFilter(t)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] px-2.5 py-1.5 text-xs transition-colors ${
                          active
                            ? "bg-[var(--primary-soft)] font-semibold text-[var(--primary-text)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                          {t}
                        </span>
                        <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Right Main Board: Team Matrix OR Monthly Calendar Grid OR Weekly Card Board */}
            {viewMode === "team" ? (() => {
              const daysInMonth = new Date(
                anchorDate.getFullYear(),
                anchorDate.getMonth() + 1,
                0
              ).getDate();
              const monthDays = Array.from({ length: daysInMonth }, (_, i) => {
                const dt = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), i + 1);
                return {
                  date: dt,
                  dateKey: toDateKey(dt),
                  dayNum: i + 1,
                  dayShort: dt.toLocaleDateString("en-US", { weekday: "narrow" }),
                  isSunday: dt.getDay() === 0,
                  isSaturday: dt.getDay() === 6,
                };
              });

              return (
                <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#bfdbfe] bg-white/95 shadow-[var(--shadow-md)] dark:border-[#334155] dark:bg-[#1e293b]/95">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f172a] dark:bg-[#0b1220] px-5 py-3.5 text-white">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                        All Employees Matrix
                      </div>
                      <div className="mt-0.5 text-sm font-bold tracking-tight">
                        {anchorDate.toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span>{safeEmployees.length} employees</span>
                      <span className="opacity-50">•</span>
                      <span>{daysInMonth} days</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] bg-[#f8fafc] dark:bg-[#0f172a]/70">
                          <th className="sticky left-0 z-10 min-w-[180px] border-r border-[var(--border-subtle)] bg-[#f8fafc] px-3 py-2 text-left text-[10.5px] font-bold uppercase tracking-wide text-[var(--text-secondary)] dark:bg-[#0f172a]">
                            Employee
                          </th>
                          {monthDays.map((d) => (
                            <th
                              key={d.dateKey}
                              className={`min-w-[28px] px-0.5 py-1.5 text-center font-mono ${
                                d.isSunday
                                  ? "bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                                  : "text-[var(--text-secondary)]"
                              }`}
                            >
                              <div className="text-[9px] font-normal opacity-75">
                                {d.dayShort}
                              </div>
                              <div className="text-[10px] font-bold">{d.dayNum}</div>
                            </th>
                          ))}
                          <th className="sticky right-0 z-10 min-w-[120px] border-l border-[var(--border-subtle)] bg-[#f8fafc] px-2.5 py-2 text-center text-[10px] font-bold uppercase text-[var(--text-secondary)] dark:bg-[#0f172a]">
                            P / A / ! / Hrs
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {safeEmployees.map((emp) => {
                          const empRecs = safeRecords.filter(
                            (r) => r.employeeId === emp.id && r.date.startsWith(monthPrefix)
                          );
                          const byDate = new Map(empRecs.map((r) => [r.date, r]));
                          let presentCount = 0;
                          let absentCount = 0;
                          let flagCount = 0;
                          const empHrs = Number(
                            empRecs
                              .reduce((s, r) => s + (Number(r.netHours) || 0), 0)
                              .toFixed(1)
                          );

                          return (
                            <tr
                              key={emp.id}
                              className="hover:bg-[var(--bg-canvas)]/60"
                            >
                              <td className="sticky left-0 z-10 border-r border-[var(--border-subtle)] bg-white px-3 py-2 dark:bg-[#1e293b]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedEmpId(emp.id);
                                    setViewMode("month");
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 text-left hover:text-[var(--primary-text)]"
                                >
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[9.5px] font-bold text-[var(--primary-text)]">
                                    {getInitials(emp.name)}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block truncate font-semibold text-[var(--text-primary)]">
                                      {emp.name}
                                    </span>
                                    <span className="block font-mono text-[9.5px] text-[var(--text-muted)]">
                                      {emp.id}
                                    </span>
                                  </span>
                                </button>
                              </td>

                              {monthDays.map((d) => {
                                const rec = byDate.get(d.dateKey);
                                const flags = rec ? detectPunchAnomalies(rec) : [];
                                const hasDanger = flags.some((f) => f.severity === "danger");
                                const hasWarn = flags.length > 0 && !hasDanger;

                                let code = "";
                                let cls = "text-[var(--text-muted)]/40";
                                let tip = `${emp.name} • ${d.dateKey}`;

                                if (rec) {
                                  if (rec.entryType === "Leave") {
                                    code = "LV";
                                    cls = "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300";
                                    tip += " • Leave";
                                  } else {
                                    presentCount += 1;
                                    if (hasDanger) {
                                      flagCount += 1;
                                      code = "!";
                                      cls = "bg-rose-500 text-white";
                                      tip += ` • ${flags.map((f) => f.reason).join(", ")}`;
                                    } else if (rec.entryType === "Half Day") {
                                      code = "HD";
                                      cls = "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300";
                                      tip += ` • Half Day (${rec.netHours}h)`;
                                    } else if (hasWarn) {
                                      flagCount += 1;
                                      code = flags[0].code === "LATE" ? "L" : "E";
                                      cls = "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
                                      tip += ` • ${flags.map((f) => f.reason).join(", ")}`;
                                    } else {
                                      code = "P";
                                      cls = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
                                      tip += ` • ${rec.task} (${rec.netHours}h)`;
                                    }
                                  }
                                } else if (d.isSunday) {
                                  code = "·";
                                  cls = "bg-[var(--bg-canvas)] text-[var(--text-muted)]/50";
                                  tip += " • Weekly Off";
                                } else if (!d.isSaturday) {
                                  absentCount += 1;
                                  code = "A";
                                  cls = "bg-rose-50 text-rose-500 dark:bg-rose-950/30 dark:text-rose-400";
                                  tip += " • No punch (click for quick actions)";
                                } else {
                                  code = "";
                                  cls = "hover:bg-[var(--bg-surface-subtle)]";
                                }

                                return (
                                  <td key={d.dateKey} className="p-0.5 text-center">
                                    <button
                                      type="button"
                                      title={tip}
                                      onClick={() => {
                                        if (rec) {
                                          setSelectedEmpId(emp.id);
                                          openEditBlock(rec);
                                        } else {
                                          openQuickAction(emp, d.dateKey);
                                        }
                                      }}
                                      className={`flex h-6 w-full min-w-[22px] cursor-pointer items-center justify-center rounded-[4px] font-mono text-[9.5px] font-bold transition-transform hover:scale-105 ${cls}`}
                                    >
                                      {code}
                                    </button>
                                  </td>
                                );
                              })}

                              <td className="sticky right-0 z-10 border-l border-[var(--border-subtle)] bg-white px-2 py-2 text-center font-mono text-[10.5px] tabular-nums dark:bg-[#1e293b]">
                                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                  {presentCount}
                                </span>
                                <span className="text-[var(--text-muted)]">/</span>
                                <span className="font-bold text-rose-600 dark:text-rose-400">
                                  {absentCount}
                                </span>
                                <span className="text-[var(--text-muted)]">/</span>
                                <span className="font-bold text-amber-600 dark:text-amber-400">
                                  {flagCount}
                                </span>
                                <span className="ml-1.5 font-bold text-[var(--text-primary)]">
                                  {empHrs}h
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Team Matrix Legend */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-5 py-2.5 text-[11px] text-[var(--text-muted)] ">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-emerald-100 px-1 font-mono text-[9px] font-bold text-emerald-800">P</span> Present</span>
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-amber-100 px-1 font-mono text-[9px] font-bold text-amber-800">L</span> Late</span>
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-amber-100 px-1 font-mono text-[9px] font-bold text-amber-800">E</span> Early</span>
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-orange-100 px-1 font-mono text-[9px] font-bold text-orange-800">HD</span> Half Day</span>
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">!</span> Anomaly</span>
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-rose-50 px-1 font-mono text-[9px] font-bold text-rose-500">A</span> Absent</span>
                      <span className="inline-flex items-center gap-1"><span className="rounded bg-rose-100 px-1 font-mono text-[9px] font-bold text-rose-700">LV</span> Leave</span>
                    </div>
                    <span>Click any A cell for quick actions</span>
                  </div>
                </div>
              );
            })() : viewMode === "month" ? (
              <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#bfdbfe] bg-white/95 shadow-[var(--shadow-md)] dark:border-[#334155] dark:bg-[#1e293b]/95">
                {/* Gradient Month Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f172a] dark:bg-[#0b1220] px-5 py-3.5 text-white">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                      Monthly Timesheet
                    </div>
                    <div className="mt-0.5 text-sm font-bold tracking-tight">
                      {anchorDate.toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs">
                    <div className="text-right">
                      <div className="text-[10px] font-sans uppercase text-white/75">
                        Month Total
                      </div>
                      <div className="text-sm font-bold tabular-nums">{monthTotal}h</div>
                    </div>
                    <div className="hidden h-7 w-px bg-white/25 sm:block" />
                    <div className="hidden text-right sm:block">
                      <div className="text-[10px] font-sans uppercase text-white/75">
                        Days Logged
                      </div>
                      <div className="text-sm font-bold tabular-nums">{monthLoggedDays}</div>
                    </div>
                    <div className="hidden h-7 w-px bg-white/25 sm:block" />
                    <div className="hidden text-right sm:block">
                      <div className="text-[10px] font-sans uppercase text-white/75">
                        Avg / Day
                      </div>
                      <div className="text-sm font-bold tabular-nums">{monthAvgHours}h</div>
                    </div>
                    <div className="hidden h-7 w-px bg-white/25 sm:block" />
                    <div className="hidden text-right sm:block">
                      <div className="text-[10px] font-sans uppercase text-white/75">
                        Overtime
                      </div>
                      <div className="text-sm font-bold tabular-nums">{monthOt}h</div>
                    </div>
                  </div>
                </div>

                {/* Day-of-Week Header + WK Total Column */}
                <div className="overflow-x-auto">
                  <div className="min-w-[720px]">
                    <div className="grid grid-cols-[repeat(7,minmax(0,1fr))_76px] border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-secondary)] ">
                      {WEEKDAYS_SHORT.map((w) => (
                        <div key={w} className="px-2.5 py-2 text-center">
                          {w}
                        </div>
                      ))}
                      <div className="border-l border-[var(--border-subtle)] px-2 py-2 text-center text-[var(--primary-text)]">
                        WK
                      </div>
                    </div>

                    {/* Month Weeks Rows */}
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {monthWeeks.map((weekRow, wIdx) => {
                        const wkTotal = Number(
                          weekRow
                            .reduce((sum, cell) => {
                              const dayHrs = empAllRecords
                                .filter((r) => r.date === cell.dateKey)
                                .filter((r) =>
                                  monthTypeFilter === "All"
                                    ? true
                                    : r.entryType === monthTypeFilter
                                )
                                .reduce((s, r) => s + (Number(r.netHours) || 0), 0);
                              return sum + dayHrs;
                            }, 0)
                            .toFixed(1)
                        );
                        const wkOt = Number(
                          weekRow
                            .reduce((sum, cell) => {
                              const dayOt = empAllRecords
                                .filter((r) => r.date === cell.dateKey)
                                .reduce((s, r) => s + (Number(r.overtimeHours) || 0), 0);
                              return sum + dayOt;
                            }, 0)
                            .toFixed(1)
                        );

                        return (
                          <div
                            key={wIdx}
                            className="grid grid-cols-[repeat(7,minmax(0,1fr))_76px] divide-x divide-[var(--border-subtle)]"
                          >
                            {weekRow.map((cell) => {
                              const rawItems = empAllRecords.filter(
                                (r) => r.date === cell.dateKey
                              );
                              const items =
                                monthTypeFilter === "All"
                                  ? rawItems
                                  : rawItems.filter(
                                      (r) => r.entryType === monthTypeFilter
                                    );
                              const dayHrs = Number(
                                items
                                  .reduce((s, r) => s + (Number(r.netHours) || 0), 0)
                                  .toFixed(1)
                              );
                              const hasOt = items.some(
                                (r) => Number(r.overtimeHours) > 0
                              );
                              const isSunday = cell.date.getDay() === 0;

                              return (
                                <div
                                  key={cell.dateKey}
                                  onClick={() => openNewBlock(cell.dateKey)}
                                  className={`group flex min-h-[100px] cursor-pointer flex-col gap-1.5 p-2 transition-colors ${
                                    cell.isToday
                                      ? "bg-[#eff6ff] ring-1 ring-inset ring-[var(--primary)] dark:bg-[#172554]/40"
                                      : !cell.isCurrentMonth
                                      ? "bg-[var(--bg-canvas)]/60 opacity-45"
                                      : isSunday
                                      ? "bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-surface-subtle)]/70"
                                      : hasOt
                                      ? "border-t-2 border-t-amber-400/80 bg-[var(--bg-surface)] hover:bg-[#f8fafc] dark:hover:bg-[#263348]/40"
                                      : "hover:bg-[#f8fafc] dark:hover:bg-[#263348]/40"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span
                                      className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums ${
                                        cell.isToday
                                          ? "bg-[var(--primary)] text-white"
                                          : "text-[var(--text-primary)]"
                                      }`}
                                    >
                                      {cell.dayNum}
                                    </span>
                                    {dayHrs > 0 ? (
                                      <span
                                        className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums ${
                                          hasOt
                                            ? "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]"
                                            : "bg-[var(--primary-soft)] text-[var(--primary-text)]"
                                        }`}
                                      >
                                        {dayHrs}h{hasOt ? "+" : ""}
                                      </span>
                                    ) : (
                                      <Plus className="h-3 w-3 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                                    )}
                                  </div>

                                  <div className="flex flex-1 flex-col gap-1">
                                    {items.slice(0, 2).map((it) => {
                                      const sm =
                                        BLOCK_STYLE[it.entryType] || BLOCK_STYLE.Work;
                                      const flags = detectPunchAnomalies(it);
                                      const hasDanger = flags.some((f) => f.severity === "danger");
                                      return (
                                        <div key={it.id} className="space-y-0.5">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openEditBlock(it);
                                            }}
                                            title={
                                              flags.length > 0
                                                ? `${it.notes || it.task}\n⚠ ${flags.map((f) => f.reason).join(" • ")}`
                                                : it.notes || it.task
                                            }
                                            className={`w-full cursor-pointer truncate rounded-[5px] border px-1.5 py-1 text-left text-[10px] font-semibold transition-all hover:brightness-95 ${
                                              hasDanger
                                                ? "border-rose-300 border-l-[3px] border-l-rose-500 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                                                : `${sm.bg} ${sm.border} ${sm.text}`
                                            }`}
                                          >
                                            {it.startTime !== "—"
                                              ? `${it.startTime}–${it.endTime}`
                                              : it.entryType}
                                          </button>
                                          {flags.length > 0 && (
                                            <div className="flex flex-wrap gap-1">
                                              {flags.map((f) => (
                                                <span
                                                  key={f.code}
                                                  title={f.reason}
                                                  className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[8.5px] font-bold leading-none ${
                                                    f.severity === "danger"
                                                      ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                                  }`}
                                                >
                                                  {f.severity === "danger" && (
                                                    <AlertTriangle className="h-2.5 w-2.5" />
                                                  )}
                                                  {f.label}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                    {items.length > 2 && (
                                      <span className="px-1 text-[9.5px] font-semibold text-[var(--text-muted)]">
                                        +{items.length - 2} more
                                      </span>
                                    )}
                                    {items.length === 0 &&
                                      cell.isCurrentMonth &&
                                      (isSunday ? (
                                        <span className="mt-auto text-[9.5px] font-medium text-[var(--text-muted)]/70">
                                          Off
                                        </span>
                                      ) : cell.date.getDay() !== 6 ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            openQuickAction(selectedEmployee, cell.dateKey);
                                          }}
                                          className="mt-auto inline-flex w-fit cursor-pointer items-center rounded bg-rose-50 px-1.5 py-0.5 text-[9.5px] font-medium text-rose-600 transition-colors hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300"
                                        >
                                          No punch
                                        </button>
                                      ) : null)}
                                  </div>
                                </div>
                              );
                            })}

                            {/* Weekly Summary Cell (click to drill into Week view) */}
                            <button
                              type="button"
                              onClick={() => {
                                const targetCell =
                                  weekRow.find((c) => c.isCurrentMonth) || weekRow[0];
                                setAnchorDate(targetCell.date);
                                setViewMode("week");
                              }}
                              title="Click to open this week"
                              className="flex cursor-pointer flex-col items-center justify-center gap-1 bg-[#f8fafc] px-2 text-center transition-colors hover:bg-[var(--primary-soft)] dark:bg-[#0f172a]/50 dark:hover:bg-[#172554]/50"
                            >
                              <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                                {wkTotal > 0 ? `${wkTotal}h` : "—"}
                              </span>
                              {wkTotal > 0 && (
                                <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                                  <div
                                    className={`h-full rounded-full ${
                                      wkOt > 0
                                        ? "bg-amber-500"
                                        : "bg-[var(--primary)]"
                                    }`}
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.round((wkTotal / 40) * 100)
                                      )}%`,
                                    }}
                                  />
                                </div>
                              )}
                              {wkOt > 0 && (
                                <span className="font-mono text-[9.5px] font-semibold text-[var(--status-pending-text)]">
                                  +{wkOt}h OT
                                </span>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Anchored Monthly Footer with Legend */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-5 py-3 text-xs ">
                  <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {monthLoggedDays} day{monthLoggedDays === 1 ? "" : "s"} logged
                    </span>
                    <span className="text-[var(--text-muted)]">•</span>
                    <span>
                      No punch:{" "}
                      <strong className="font-mono text-rose-600 dark:text-rose-400">
                        {monthAbsentWeekdays}
                      </strong>
                    </span>
                    <span className="text-[var(--text-muted)]">•</span>
                    <span>
                      Overtime:{" "}
                      <strong className="font-mono text-[var(--status-pending-text)]">
                        {monthOt}h
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Work
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      OT &gt;8h
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-rose-400" />
                      No punch
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                      {monthTotal}h in{" "}
                      {anchorDate.toLocaleDateString("en-US", { month: "short" })}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
            <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#bfdbfe] bg-white/95 shadow-[var(--shadow-md)] dark:border-[#334155] dark:bg-[#1e293b]/95">
              {/* Top Gradient Summary Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f172a] dark:bg-[#0b1220] px-5 py-3.5 text-white">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                    Weekly Timesheet
                  </div>
                  <div className="mt-0.5 text-sm font-bold tracking-tight">
                    {weekDays[0].shortLabel} – {weekDays[6].shortLabel},{" "}
                    {weekDays[6].date.getFullYear()}
                  </div>
                </div>

                <div className="flex items-center gap-4 font-mono text-xs">
                  <div className="text-right">
                    <div className="text-[10px] font-sans uppercase text-white/75">
                      Weekly Total
                    </div>
                    <div className="text-sm font-bold tabular-nums">
                      {weekTotal}h{" "}
                      <span className="font-normal text-white/75">/ 40h</span>
                    </div>
                  </div>
                  <div className="hidden h-7 w-px bg-white/25 sm:block" />
                  <div className="hidden text-right sm:block">
                    <div className="text-[10px] font-sans uppercase text-white/75">
                      Billable
                    </div>
                    <div className="text-sm font-bold tabular-nums">
                      {weekBillable}h
                    </div>
                  </div>
                </div>
              </div>

              {/* Balanced Horizontal Day Rows (Mon → Sun) */}
              <div className="divide-y divide-[var(--border-subtle)]">
                {weekDays.map((day) => {
                  const rawItems = empAllRecords.filter(
                    (r) => r.date === day.dateKey
                  );
                  const items =
                    monthTypeFilter === "All"
                      ? rawItems
                      : rawItems.filter((r) => r.entryType === monthTypeFilter);
                  const hrs = Number(
                    items
                      .reduce((s, r) => s + (Number(r.netHours) || 0), 0)
                      .toFixed(1)
                  );
                  const hasOt = items.some((r) => Number(r.overtimeHours) > 0);
                  const dayPct = Math.min(100, Math.round((hrs / 8) * 100));

                  return (
                    <div
                      key={day.dateKey}
                      onClick={() => openNewBlock(day.dateKey)}
                      className={`group flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:px-5 ${
                        day.isToday
                          ? "bg-[var(--primary-soft)]/50 "
                          : day.isWeekend
                          ? "bg-[var(--bg-canvas)]/60 hover:bg-[var(--bg-surface-subtle)]/70"
                          : "hover:bg-[#f8fafc] dark:hover:bg-[#263348]/50"
                      }`}
                    >
                      {/* Date Badge Column */}
                      <div className="flex w-28 shrink-0 items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[10px] font-bold tabular-nums ${
                            day.isToday
                              ? "bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                              : day.isWeekend
                              ? "border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]"
                              : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          }`}
                        >
                          <span className="text-[9px] font-semibold uppercase leading-none opacity-80">
                            {day.dayShort}
                          </span>
                          <span className="mt-0.5 text-sm leading-none">
                            {day.dayNum}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)]">
                            {day.isToday
                              ? "Today"
                              : day.date.toLocaleDateString("en-US", {
                                  month: "short",
                                })}
                          </div>
                          <div className="text-[10.5px] text-[var(--text-muted)]">
                            {day.isWeekend ? "Weekend" : "Workday"}
                          </div>
                        </div>
                      </div>

                      {/* Horizontal Flowing Entry Chips */}
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        {items.length === 0 ? (
                          <span className="text-xs text-[var(--text-muted)]/75">
                            {day.isWeekend
                              ? "Off day"
                              : "No entries logged — click to add"}
                          </span>
                        ) : (
                          items.map((it) => {
                            const sm = BLOCK_STYLE[it.entryType] || BLOCK_STYLE.Work;
                            const flags = detectPunchAnomalies(it);
                            const hasDanger = flags.some((f) => f.severity === "danger");
                            const dot = hasDanger
                              ? "bg-rose-500"
                              : it.entryType === "Work"
                              ? "bg-[var(--secondary-text)]"
                              : it.entryType === "WFH"
                              ? "bg-[var(--primary)]"
                              : it.entryType === "Half Day"
                              ? "bg-[var(--status-pending-text)]"
                              : "bg-[var(--status-rejected-text)]";
                            return (
                              <button
                                key={it.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditBlock(it);
                                }}
                                title={
                                  flags.length > 0
                                    ? `${it.notes || it.task}\n⚠ ${flags.map((f) => f.reason).join(" • ")}`
                                    : it.notes || it.task
                                }
                                className={`inline-flex max-w-full cursor-pointer flex-wrap items-center gap-2 rounded-[8px] border px-2.5 py-1.5 text-left text-xs font-medium shadow-[var(--shadow-xs)] transition-all hover:brightness-95 ${
                                  hasDanger
                                    ? "border-rose-300 border-l-[3px] border-l-rose-500 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                                    : `${sm.bg} ${sm.border} ${sm.text}`
                                }`}
                              >
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${dot}`}
                                />
                                <span className="shrink-0 font-bold">
                                  {selectedEmployee.name}
                                </span>
                                <span className="shrink-0 opacity-50">•</span>
                                <span className="truncate font-mono text-[11px] font-medium">
                                  {it.task}
                                </span>
                                <span className="shrink-0 rounded bg-white/70 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums dark:bg-black/25">
                                  {it.netHours > 0 ? `${it.netHours}h` : "Leave"}
                                </span>
                                {flags.map((f) => (
                                  <span
                                    key={f.code}
                                    title={f.reason}
                                    className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[9.5px] font-bold leading-none ${
                                      f.severity === "danger"
                                        ? "bg-rose-200/80 text-rose-800 dark:bg-rose-900/70 dark:text-rose-200"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                    }`}
                                  >
                                    {f.severity === "danger" && (
                                      <AlertTriangle className="h-2.5 w-2.5" />
                                    )}
                                    {f.label}
                                  </span>
                                ))}
                              </button>
                            );
                          })
                        )}
                      </div>

                      {/* Right Daily Total + Progress + Add Action */}
                      <div className="flex shrink-0 items-center justify-end gap-3 sm:w-44">
                        <div className="flex w-24 flex-col items-end gap-1">
                          <div className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums">
                            {hasOt && (
                              <span className="rounded bg-[var(--status-pending-bg)] px-1 py-0.5 text-[9.5px] text-[var(--status-pending-text)]">
                                +OT
                              </span>
                            )}
                            <span
                              className={
                                hrs > 0
                                  ? "text-[var(--text-primary)]"
                                  : "text-[var(--text-muted)]"
                              }
                            >
                              {hrs > 0 ? `${hrs}h` : "0h"}
                            </span>
                          </div>
                          {!day.isWeekend && (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  hasOt
                                    ? "bg-amber-500"
                                    : "bg-[var(--primary)]"
                                }`}
                                style={{ width: `${dayPct}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openNewBlock(day.dateKey);
                          }}
                          aria-label={`Add entry on ${day.dateKey}`}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--primary)] hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Clean Anchored Weekly Progress Footer (ZERO blank space) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-5 py-3 text-xs ">
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Week Progress:
                  </span>
                  <div className="h-2 w-32 overflow-hidden rounded-full bg-white/80 dark:bg-[#0f172a]">
                    <div
                      className={`h-full rounded-full ${
                        weekTotal > 40
                          ? "bg-amber-500"
                          : "bg-[var(--primary)]"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.round((weekTotal / 40) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono font-semibold tabular-nums">
                    {Math.round((weekTotal / 40) * 100)}%
                  </span>
                </div>

                <div className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {weekTotal > 40
                    ? `+${Number((weekTotal - 40).toFixed(1))}h Overtime`
                    : `${Number(Math.max(0, 40 - weekTotal).toFixed(1))}h remaining to 40h goal`}
                </div>
              </div>
            </div>
            )}
          </div>
        )}
      </main>

      {/* Right-Side Entry & Full Employee History Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          className="flex w-full max-w-md flex-col gap-0 overflow-hidden p-0 sm:max-w-[460px]"
        >
          <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4 pr-12">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[11px] font-bold text-white">
                {getInitials(selectedEmployee.name)}
              </div>
              <div>
                <SheetTitle className="text-sm font-semibold">
                  {selectedEmployee.name} ({selectedEmployee.id})
                </SheetTitle>
                <SheetDescription>
                  {selectedEmployee.client} • {selectedEmployee.project}
                </SheetDescription>
              </div>
            </div>

            <div className="mt-3 inline-flex w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              <button
                type="button"
                onClick={() => setDrawerTab("entry")}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-xs font-medium ${
                  drawerTab === "entry"
                    ? "bg-[var(--bg-surface)] font-semibold text-[var(--primary-text)] shadow-[var(--shadow-xs)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{editingId ? "Details" : "New Entry"}</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("history")}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-xs font-medium ${
                  drawerTab === "history"
                    ? "bg-[var(--bg-surface)] font-semibold text-[var(--primary-text)] shadow-[var(--shadow-xs)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <History className="h-3.5 w-3.5" />
                <span>Full History ({empAllRecords.length})</span>
              </button>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-5 py-4 text-xs">
            {drawerTab === "entry" ? (
              editingId ? (() => {
                const activeRec = safeRecords.find((r) => r.id === editingId);
                const flags = activeRec ? detectPunchAnomalies(activeRec) : [];
                const sm = BLOCK_STYLE[activeRec?.entryType] || BLOCK_STYLE.Work;
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          Date
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                          {activeRec?.date || formDate}
                        </div>
                      </div>
                      <span
                        className={`rounded-[6px] border px-2.5 py-1 text-[11px] font-bold ${sm.bg} ${sm.border} ${sm.text}`}
                      >
                        {activeRec?.entryType || formType}
                      </span>
                    </div>

                    {flags.length > 0 && (
                      <div className="space-y-1.5 rounded-[10px] border border-amber-200 bg-amber-50 p-3 dark:border-amber-800/60 dark:bg-amber-950/30">
                        {flags.map((f) => (
                          <div
                            key={f.code}
                            className={`flex items-center gap-2 text-[11.5px] font-semibold ${
                              f.severity === "danger"
                                ? "text-rose-700 dark:text-rose-300"
                                : "text-amber-800 dark:text-amber-300"
                            }`}
                          >
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>{f.reason}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          First Punch
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                          {activeRec?.firstPunch || activeRec?.startTime || "—"}
                        </div>
                      </div>
                      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          Last Punch
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                          {activeRec?.lastPunch || activeRec?.endTime || "—"}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
                        <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                          Net Hours
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--primary-text)]">
                          {activeRec?.netHours ?? 0}h
                        </div>
                      </div>
                      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
                        <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                          Overtime
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--status-pending-text)]">
                          {activeRec?.overtimeHours ?? 0}h
                        </div>
                      </div>
                      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
                        <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                          Break
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                          {activeRec?.breakMinutes ?? 0}m
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        Record Details
                      </div>
                      <div className="font-mono text-xs font-medium text-[var(--text-primary)]">
                        {activeRec?.task || formTask}
                      </div>
                      {(activeRec?.notes || formNotes) && (
                        <p className="text-[11.5px] text-[var(--text-secondary)]">
                          {activeRec?.notes || formNotes}
                        </p>
                      )}
                    </div>

                    {/* Employee Self-Entry vs Admin Actual Comparison */}
                    {activeRec && (() => {
                      const existingSelf = safeSelfEntries.find(
                        (s) =>
                          s.employeeId === activeRec.employeeId &&
                          s.date === activeRec.date
                      );
                      const selfCalc = calcShift(
                        selfDraftStart,
                        selfDraftEnd,
                        Number(selfDraftBreak) || 0,
                        selectedEmployee.dailyCap || 8,
                        "Work"
                      );
                      const selfHrs = existingSelf
                        ? Number(existingSelf.netHours || 0)
                        : null;
                      const adminHrs = Number(activeRec.netHours || 0);
                      const varMins =
                        selfHrs !== null ? Math.round((selfHrs - adminHrs) * 60) : null;
                      const varStatus =
                        varMins === null
                          ? "Missing Entry"
                          : Math.abs(varMins) <= RECONCILIATION_TOLERANCE_MINUTES
                          ? "Match"
                          : varMins > 0
                          ? "Over-reported"
                          : "Under-reported";

                      const handleSaveSelf = () => {
                        if (!selfCalc.valid) {
                          flash(selfCalc.error);
                          return;
                        }
                        const entry = {
                          id: `SELF-${activeRec.employeeId}-${activeRec.date}`,
                          employeeId: activeRec.employeeId,
                          date: activeRec.date,
                          entryType: "Work",
                          startTime: selfDraftStart,
                          endTime: selfDraftEnd,
                          breakMinutes: Number(selfDraftBreak) || 0,
                          netHours: selfCalc.netHours,
                          notes: selfDraftNotes.trim(),
                          submittedAt: new Date().toISOString(),
                        };
                        setSelfEntries((prev) => {
                          const list = Array.isArray(prev) ? prev : [];
                          const idx = list.findIndex(
                            (s) =>
                              s.employeeId === entry.employeeId &&
                              s.date === entry.date
                          );
                          if (idx >= 0) {
                            const copy = [...list];
                            copy[idx] = entry;
                            return copy;
                          }
                          return [...list, entry];
                        });
                        flash(
                          `Saved your self-entry (${selfCalc.netHours}h) for ${activeRec.date}. Variance updated in Admin Portal!`
                        );
                      };

                      return (
                        <div className="space-y-3 rounded-[10px] border border-[#c7d2fe] bg-[var(--bg-canvas)] p-3.5 dark:border-[#3730a3]/60 ">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--primary-text)]">
                              Employee Self-Entry &amp; Variance
                            </span>
                            <span
                              className={`rounded-[5px] px-2 py-0.5 font-mono text-[10px] font-bold ${
                                varStatus === "Match"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : varStatus === "Over-reported"
                                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                  : varStatus === "Under-reported"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300"
                              }`}
                            >
                              {varStatus}
                              {varMins !== null
                                ? ` (${varMins > 0 ? "+" : ""}${varMins}m)`
                                : ""}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <label className="space-y-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                              <span>My Start</span>
                              <Input
                                type="time"
                                value={selfDraftStart}
                                onChange={(e) => setSelfDraftStart(e.target.value)}
                                className="h-8 font-mono text-[11px]"
                              />
                            </label>
                            <label className="space-y-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                              <span>My End</span>
                              <Input
                                type="time"
                                value={selfDraftEnd}
                                onChange={(e) => setSelfDraftEnd(e.target.value)}
                                className="h-8 font-mono text-[11px]"
                              />
                            </label>
                            <label className="space-y-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                              <span>Break (m)</span>
                              <Input
                                type="number"
                                min="0"
                                max="360"
                                value={selfDraftBreak}
                                onChange={(e) => setSelfDraftBreak(e.target.value)}
                                className="h-8 font-mono text-[11px]"
                              />
                            </label>
                          </div>

                          <Input
                            value={selfDraftNotes}
                            onChange={(e) => setSelfDraftNotes(e.target.value)}
                            placeholder="Optional note (e.g. client call, WFH, extended deployment)"
                            className="h-8 text-[11px]"
                          />

                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                              Self:{" "}
                              <strong className="text-[var(--primary-text)]">
                                {selfCalc.valid ? `${selfCalc.netHours}h` : "—"}
                              </strong>{" "}
                              vs Admin:{" "}
                              <strong className="text-[var(--text-primary)]">
                                {adminHrs}h
                              </strong>
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleSaveSelf}
                            >
                              Save My Time
                            </Button>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Admin punch record is read-only
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDrawerOpen(false)}
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                );
              })() : (
              <form onSubmit={handleSaveBlock} className="space-y-3">
                {formError && (
                  <div className="rounded-[8px] border border-[var(--status-rejected-border)] bg-[var(--status-rejected-bg)] px-3 py-2 text-[11px] text-[var(--status-rejected-text)]">
                    {formError}
                  </div>
                )}

                <label className="block space-y-1 font-medium text-[var(--text-secondary)]">
                  <span>Task / Work Description *</span>
                  <Input
                    autoFocus
                    value={formTask}
                    onChange={(e) => setFormTask(e.target.value)}
                    placeholder="e.g. Client SLA handover & ticket triage"
                    required
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1 font-medium text-[var(--text-secondary)]">
                    <span>Date</span>
                    <Input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </label>
                  <label className="space-y-1 font-medium text-[var(--text-secondary)]">
                    <span>Type</span>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value)}
                      className="h-9 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                    >
                      {ENTRY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {formType !== "Leave" && (
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1 font-medium text-[var(--text-secondary)]">
                      <span>Start</span>
                      <Input
                        type="time"
                        value={formStart}
                        onChange={(e) => setFormStart(e.target.value)}
                        className="font-mono"
                        required
                      />
                    </label>
                    <label className="space-y-1 font-medium text-[var(--text-secondary)]">
                      <span>End</span>
                      <Input
                        type="time"
                        value={formEnd}
                        onChange={(e) => setFormEnd(e.target.value)}
                        className="font-mono"
                        required
                      />
                    </label>
                    <label className="space-y-1 font-medium text-[var(--text-secondary)]">
                      <span>Break (m)</span>
                      <Input
                        type="number"
                        min="0"
                        max="360"
                        value={formBreak}
                        onChange={(e) => setFormBreak(e.target.value)}
                        className="font-mono"
                      />
                    </label>
                  </div>
                )}

                {formType !== "Leave" && (
                  <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] tabular-nums">
                    <span className="text-[var(--text-secondary)]">
                      Duration:{" "}
                      <strong className="text-[var(--text-primary)]">
                        {liveCalc.valid ? `${liveCalc.netHours}h` : "—"}
                      </strong>
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-sans text-xs text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={formBillable}
                        onChange={(e) => setFormBillable(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[var(--primary)]"
                      />
                      <span>Billable</span>
                    </label>
                  </div>
                )}

                <label className="block space-y-1 font-medium text-[var(--text-secondary)]">
                  <span>Notes</span>
                  <textarea
                    rows={3}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Optional notes for billing or client review..."
                    className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </label>

                <div className="flex items-center justify-between pt-2">
                  {editingId ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteBlock(editingId)}
                      className="text-[var(--status-rejected-text)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  ) : (
                    <span />
                  )}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDrawerOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Save Block
                    </Button>
                  </div>
                </div>
              </form>
              )
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <div className="relative min-w-[140px] flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <Input
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      placeholder="Search history..."
                      className="h-9 pl-8 text-xs"
                    />
                  </div>
                  <select
                    value={historyType}
                    onChange={(e) => setHistoryType(e.target.value)}
                    className="h-9 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
                  >
                    <option value="All">All</option>
                    {ENTRY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setHistoryManualOnly((v) => !v)}
                    className={`h-9 cursor-pointer rounded-[8px] border px-2.5 text-xs font-semibold transition-colors ${
                      historyManualOnly
                        ? "border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Added by me
                  </button>
                </div>

                {filteredHistory.length === 0 ? (
                  <p className="py-8 text-center text-[var(--text-muted)]">
                    {historyManualOnly
                      ? "No manually added entries found for this employee."
                      : "No history records found."}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {filteredHistory.map((item) => {
                      const sm = BLOCK_STYLE[item.entryType] || BLOCK_STYLE.Work;
                      const isManual =
                        !String(item.id || "").startsWith("PUNCH-") &&
                        !String(item.id || "").startsWith("IMP-");
                      return (
                        <li
                          key={item.id}
                          className="flex items-stretch gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 transition-colors hover:border-[var(--primary)]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const [y, m, d] = item.date.split("-").map(Number);
                              setAnchorDate(new Date(y, m - 1, d));
                              openEditBlock(item);
                            }}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-[var(--text-primary)]">
                                {item.date}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {isManual && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                    Manual
                                  </span>
                                )}
                                <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sm.bg} ${sm.text}`}>
                                  {item.entryType}
                                </span>
                              </div>
                            </div>
                            <div className="mt-1 truncate font-medium text-[var(--text-primary)]">
                              {item.task}
                            </div>
                            <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
                              <span>
                                {item.startTime !== "—" ? `${item.startTime}–${item.endTime}` : "Leave"}
                              </span>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {item.netHours}h
                              </span>
                            </div>
                          </button>

                          {isManual && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRecords((prev) =>
                                  (Array.isArray(prev) ? prev : []).filter(
                                    (r) => r.id !== item.id
                                  )
                                );
                                flash(`Removed manual entry from ${item.date}.`);
                              }}
                              title="Remove this manually added entry"
                              aria-label={`Remove entry ${item.task}`}
                              className="flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-rose-200 bg-rose-50 px-2.5 text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* #5 Missing / No-Punch Quick Action Dialog */}
      <Dialog
        open={Boolean(quickActionTarget)}
        onOpenChange={(open) => {
          if (!open) setQuickActionTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Quick Action</DialogTitle>
            <DialogDescription>
              {quickActionTarget
                ? `${quickActionTarget.emp.name} • ${quickActionTarget.dateKey}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-2 py-2">
            <Button
              type="button"
              onClick={() => handleQuickMarkStatus("Present")}
              className="justify-start bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark Present (09:00 – 18:00 • 8h)</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleQuickMarkStatus("Leave")}
              className="justify-start border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Mark as Leave</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleQuickMarkStatus("custom")}
              className="justify-start"
            >
              <Plus className="h-4 w-4" />
              <span>Add Custom Punch Time</span>
            </Button>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setQuickActionTarget(null)}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Employee Dialog */}
      <Dialog open={addEmpOpen} onOpenChange={setAddEmpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Employee</DialogTitle>
            <DialogDescription>
              Add a deployed employee to track their time blocks &amp; history.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddEmployee} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Employee Name *</span>
                <Input
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  required
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Employee ID *</span>
                <Input
                  value={newEmpId}
                  onChange={(e) => setNewEmpId(e.target.value)}
                  required
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Client</span>
                <Input
                  value={newEmpClient}
                  onChange={(e) => setNewEmpClient(e.target.value)}
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Project</span>
                <Input
                  value={newEmpProject}
                  onChange={(e) => setNewEmpProject(e.target.value)}
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Location</span>
              <Input
                value={newEmpLocation}
                onChange={(e) => setNewEmpLocation(e.target.value)}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddEmpOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Employee</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
