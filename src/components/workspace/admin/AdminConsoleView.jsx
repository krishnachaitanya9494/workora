"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GitCompareArrows,
  History,
  Lock,
  LogOut,
  PieChart,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/Sheet";
import {
  ADMIN_STORAGE_KEYS,
  DEMO_ADMIN_ACCOUNT,
  authenticateAdmin,
} from "@/lib/adminAuth";
import {
  PUNCH_EMPLOYEES,
  STORAGE_KEYS,
  buildPunchTimeRecords,
  parseUploadedPunchRows,
} from "@/lib/punchReportData";
import {
  DISCREPANCY_NOTES_KEY,
  RECONCILIATION_TOLERANCE_MINUTES,
  SELF_STORAGE_KEY,
  buildInitialSelfEntries,
  computeReconciliation,
  exportVarianceCsv,
} from "@/lib/reconciliation";
import { useLocalStorage } from "@/lib/storage";

const STATUS_STYLE = {
  Match: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  "Over-reported": "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
  "Under-reported": "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  "Missing Entry": "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800",
  "Missing Punch": "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
};

function formatDuration(hrs) {
  const totalMins = Math.round(Math.abs(Number(hrs) || 0) * 60);
  if (totalMins === 0) return "0m";
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatSignedHours(hrs) {
  const n = Number(hrs) || 0;
  if (Math.round(n * 60) === 0) return "0m";
  return `${n > 0 ? "+" : "-"}${formatDuration(n)}`;
}

function formatSignedMins(mins) {
  const n = Math.round(Number(mins) || 0);
  if (n === 0) return "0m";
  return `${n > 0 ? "+" : ""}${formatDuration(n / 60).replace(/^/, n < 0 ? "-" : "")}`;
}

export default function AdminConsoleView() {
  const [session, setSession, sessionLoaded] = useLocalStorage(
    ADMIN_STORAGE_KEYS.SESSION,
    null
  );
  const [uploads, setUploads] = useLocalStorage(ADMIN_STORAGE_KEYS.UPLOADS, []);
  const [employees, setEmployees] = useLocalStorage(
    STORAGE_KEYS.EMPLOYEES,
    PUNCH_EMPLOYEES
  );
  const [records, setRecords, recLoaded] = useLocalStorage(
    STORAGE_KEYS.RECORDS,
    null
  );
  const [selfEntries, setSelfEntries, selfLoaded] = useLocalStorage(
    SELF_STORAGE_KEY,
    null
  );
  const [discrepancyNotes] = useLocalStorage(DISCREPANCY_NOTES_KEY, {});

  // Admin Console tabs: "variance" | "upload"
  const [activeTab, setActiveTab] = useState("variance");

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Upload & preview state
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [importMode, setImportMode] = useState("merge"); // "merge" | "replace"
  const [preview, setPreview] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [toast, setToast] = useState("");

  // Variance filters
  const [anchorMonth, setAnchorMonth] = useState(() => new Date(2026, 10, 1)); // Nov 2026
  const [search, setSearch] = useState("");
  const [empFilter, setEmpFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("Flagged");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPage, setDrawerPage] = useState(1);
  const [showCharts, setShowCharts] = useState(true);
  const [chartMetric, setChartMetric] = useState("status"); // "status" | "hours" | "accuracy"
  const [chartType, setChartType] = useState("donut"); // "donut" | "hbar" | "vbar"
  const [hoveredChartLabel, setHoveredChartLabel] = useState(null);
  const [listSearch, setListSearch] = useState("");
  const PAGE_SIZE = 15;

  // Seed default records if empty after hydration
  useEffect(() => {
    if (!recLoaded || !selfLoaded) return;
    if (records === null) {
      const seededAdmin = buildPunchTimeRecords();
      setRecords(seededAdmin);
      if (selfEntries === null) {
        setSelfEntries(buildInitialSelfEntries(seededAdmin));
      }
      return;
    }
    if (selfEntries === null) {
      setSelfEntries(buildInitialSelfEntries(records));
    }
  }, [recLoaded, selfLoaded, records, selfEntries, setRecords, setSelfEntries]);

  const safeEmployees = useMemo(
    () =>
      Array.isArray(employees) && employees.length > 0
        ? employees
        : PUNCH_EMPLOYEES,
    [employees]
  );
  const safeRecords = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records]
  );
  const safeSelfEntries = useMemo(
    () => (Array.isArray(selfEntries) ? selfEntries : []),
    [selfEntries]
  );
  const safeUploads = Array.isArray(uploads) ? uploads : [];

  const monthPrefix = `${anchorMonth.getFullYear()}-${String(
    anchorMonth.getMonth() + 1
  ).padStart(2, "0")}-`;
  const monthLabel = anchorMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const reconciliation = useMemo(
    () =>
      computeReconciliation({
        employees: safeEmployees,
        adminRecords: safeRecords,
        selfEntries: safeSelfEntries,
        monthPrefix,
        toleranceMinutes: RECONCILIATION_TOLERANCE_MINUTES,
      }),
    [safeEmployees, safeRecords, safeSelfEntries, monthPrefix]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reconciliation.rows.filter((r) => {
      if (empFilter !== "All" && r.employeeId !== empFilter) return false;
      if (statusFilter === "Flagged" && !r.isFlagged) return false;
      if (
        statusFilter !== "All" &&
        statusFilter !== "Flagged" &&
        r.status !== statusFilter
      ) {
        return false;
      }
      if (
        q &&
        !`${r.employeeName} ${r.employeeId} ${r.date} ${r.status}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reconciliation.rows, empFilter, statusFilter, search]);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? "" : p)), 3500);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError("");
    const result = authenticateAdmin(email, password);
    if (!result.ok) {
      setLoginError(result.error);
      return;
    }
    setSession(result.session);
    setPassword("");
    flash("Signed in as Costaff Admin.");
  };

  const handleLogout = () => {
    setSession(null);
    setPreview(null);
    setUploadError("");
  };

  const processFile = async (file) => {
    if (!file) return;
    setUploadError("");
    setPreview(null);
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) {
        setUploadError("No worksheet found inside this file.");
        return;
      }
      const matrix = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], {
        header: 1,
        defval: "",
      });
      const parsed = parseUploadedPunchRows(matrix);
      if (parsed.error) {
        setUploadError(parsed.error);
        return;
      }
      setPreview({
        fileName: file.name,
        ...parsed,
      });
    } catch {
      setUploadError(
        "Could not parse file. Please upload a valid .csv, .xlsx, or .xls punch report."
      );
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  const handlePublishUpload = () => {
    if (!preview) return;

    if (importMode === "replace") {
      setEmployees(preview.employees);
      setRecords(preview.records);
    } else {
      const empMap = new Map(safeEmployees.map((e) => [e.id, e]));
      preview.employees.forEach((e) => empMap.set(e.id, e));
      setEmployees(Array.from(empMap.values()));

      const recMap = new Map(
        safeRecords.map((r) => [`${r.employeeId}|${r.date}`, r])
      );
      preview.records.forEach((r) => recMap.set(`${r.employeeId}|${r.date}`, r));
      setRecords(Array.from(recMap.values()));
    }

    if (preview.summary.firstDate) {
      const [y, m] = preview.summary.firstDate.split("-").map(Number);
      setAnchorMonth(new Date(y, m - 1, 1));
    }

    const logEntry = {
      id: `UPL-${Date.now()}`,
      fileName: preview.fileName,
      mode: importMode,
      rowCount: preview.summary.rowCount,
      empCount: preview.summary.empCount,
      firstDate: preview.summary.firstDate,
      lastDate: preview.summary.lastDate,
      uploadedBy: session?.email || DEMO_ADMIN_ACCOUNT.email,
      uploadedAt: new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    };
    setUploads((prev) => [logEntry, ...(Array.isArray(prev) ? prev : [])]);
    flash(
      `Published ${preview.summary.rowCount} actual records (${preview.summary.empCount} employees). Variance recalculated!`
    );
    setPreview(null);
    setActiveTab("variance");
  };

  const handleResetToDefault = () => {
    const ok = window.confirm(
      "Reset Admin Actuals and sample Employee Entries back to default November 2026 data?"
    );
    if (!ok) return;
    const seededAdmin = buildPunchTimeRecords();
    setEmployees(PUNCH_EMPLOYEES);
    setRecords(seededAdmin);
    setSelfEntries(buildInitialSelfEntries(seededAdmin));
    setAnchorMonth(new Date(2026, 10, 1));
    setPreview(null);
    flash("Restored default November 2026 actuals & sample employee entries.");
  };

  if (!sessionLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="h-64 w-full max-w-md animate-pulse rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  // Signed-out: Standalone Admin Sign-In Screen
  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-4 ">
        <div className="w-full max-w-md overflow-hidden rounded-[14px] border border-[#c7d2fe] bg-white/95 shadow-xl dark:border-[#334155] dark:bg-[#1e293b]/95">
          <div className="bg-[#0f172a] dark:bg-[#0b1220] px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white/15">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold">Workora Admin Portal</h1>
                <p className="text-xs text-white/80">
                  Upload actual time reports &amp; evaluate employee variance
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 p-6">
            {loginError && (
              <div className="flex items-center gap-2 rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <span>Admin Email</span>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.test"
                autoComplete="username"
                required
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <span>Password</span>
              <div className="relative">
                <Input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>

            <Button type="submit" className="w-full">
              <Lock className="h-4 w-4" />
              <span>Sign In to Admin Portal</span>
            </Button>

            <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[11px] text-[var(--text-secondary)]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  Demo Admin Credentials (local only)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_ADMIN_ACCOUNT.email);
                    setPassword(DEMO_ADMIN_ACCOUNT.password);
                  }}
                  className="cursor-pointer font-semibold text-[var(--primary-text)] hover:underline"
                >
                  Auto-fill
                </button>
              </div>
              <div className="mt-1.5 space-y-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                <div>Email: {DEMO_ADMIN_ACCOUNT.email}</div>
                <div>Password: {DEMO_ADMIN_ACCOUNT.password}</div>
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Signed-in: Standalone Admin Console
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] ">

      {/* Standalone Admin Header */}
      <header className="border-b border-[#bfdbfe]/80 bg-white/90 dark:border-[#334155] dark:bg-[#111827]/90">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[var(--text-primary)]">
                Workora Admin Portal
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Signed in as{" "}
                <strong className="font-mono text-[var(--text-secondary)]">
                  {session.email}
                </strong>{" "}
                • Tolerance: ±{RECONCILIATION_TOLERANCE_MINUTES}m
              </p>
            </div>
          </div>

          {/* Primary Admin Tabs */}
          <div className="inline-flex rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("variance")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-semibold transition-colors ${
                activeTab === "variance"
                  ? "bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              <span>Variance &amp; Evaluation</span>
              {reconciliation.summary.flaggedCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold leading-none ${
                    activeTab === "variance"
                      ? "bg-white/25 text-white"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {reconciliation.summary.flaggedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-semibold transition-colors ${
                activeTab === "upload"
                  ? "bg-[var(--primary)] text-white shadow-[var(--shadow-xs)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Actuals</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/employee">
                <span>Employee Portal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={handleResetToDefault}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-4 p-4 md:p-6">
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[8px] border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-approved-text)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {activeTab === "variance" ? (
          <>
            {/* Month Bar + Export */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-white/95 dark:bg-[#1e293b]">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setAnchorMonth(
                      (p) => new Date(p.getFullYear(), p.getMonth() - 1, 1)
                    )
                  }
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-l-[8px] hover:bg-[var(--bg-canvas)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[150px] border-x border-[var(--border-subtle)] px-3 text-center text-xs font-bold">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setAnchorMonth(
                      (p) => new Date(p.getFullYear(), p.getMonth() + 1, 1)
                    )
                  }
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-r-[8px] hover:bg-[var(--bg-canvas)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  exportVarianceCsv(filteredRows, `variance-${monthPrefix.slice(0, 7)}`)
                }
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Variance CSV</span>
              </Button>
            </div>

            {/* 4 Focused Variance KPIs */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "Admin Actual",
                  value: formatDuration(reconciliation.summary.totalAdminHrs),
                  sub: `${safeEmployees.length} employees`,
                  cls: "text-[var(--text-primary)]",
                  top: "border-t-[#0f172a] dark:border-t-slate-400",
                },
                {
                  label: "Employee Logged",
                  value: formatDuration(reconciliation.summary.totalSelfHrs),
                  sub: `${reconciliation.summary.totalComparisons} day pairs`,
                  cls: "text-[var(--primary-text)]",
                  top: "border-t-[#2563eb]",
                },
                {
                  label: "Net Variance",
                  value: formatSignedHours(reconciliation.summary.netVarianceHrs),
                  sub: `±${RECONCILIATION_TOLERANCE_MINUTES}m tolerance`,
                  cls:
                    reconciliation.summary.netVarianceHrs > 0
                      ? "text-rose-600 dark:text-rose-400"
                      : reconciliation.summary.netVarianceHrs < 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400",
                  top: "border-t-amber-500",
                },
                {
                  label: "Match Rate",
                  value: `${reconciliation.summary.matchRatePct}%`,
                  sub: `${reconciliation.summary.flaggedCount} flagged`,
                  cls: "text-emerald-600 dark:text-emerald-400",
                  top: "border-t-emerald-600",
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={`rounded-[12px] border border-slate-200 border-t-[3px] bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111827] ${kpi.top}`}
                >
                  <div className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                    {kpi.label}
                  </div>
                  <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${kpi.cls}`}>
                    {kpi.value}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {kpi.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Salesforce-style Split List + Toggleable Charts Side Panel */}
            <div
              className={`grid grid-cols-1 gap-4 ${
                showCharts ? "xl:grid-cols-[minmax(0,1fr)_320px]" : ""
              }`}
            >
              {/* Left: Crisp Numbered Evaluation List */}
              <section className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-[#f8fafc] px-4 py-3 dark:border-slate-800 dark:bg-[#0f172a]">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Employee Evaluation Scorecard
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {reconciliation.byEmployee.length} employees • Sorted by lowest accuracy • Click any row for daily breakdown
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={listSearch}
                        onChange={(e) => setListSearch(e.target.value)}
                        placeholder="Search this list..."
                        aria-label="Search scorecard list"
                        className="h-8 w-44 rounded-[7px] bg-white pl-8 text-xs dark:bg-slate-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCharts((v) => !v)}
                      title={showCharts ? "Hide Charts panel" : "Show Charts panel"}
                      aria-pressed={showCharts}
                      className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] border transition-colors ${
                        showCharts
                          ? "border-[#2563eb] bg-[#2563eb] text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      <PieChart className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmpFilter("All");
                        setStatusFilter("Flagged");
                        setDrawerPage(1);
                        setDrawerOpen(true);
                      }}
                      className="cursor-pointer rounded-[7px] border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Flagged ({reconciliation.summary.flaggedCount})
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
                        <th className="w-10 px-3 py-2.5 text-center">#</th>
                        <th className="px-4 py-2.5">Employee Name</th>
                        <th className="px-4 py-2.5 text-right">Admin</th>
                        <th className="px-4 py-2.5 text-right">Self Logged</th>
                        <th className="px-4 py-2.5 text-right">Variance</th>
                        <th className="min-w-[140px] px-4 py-2.5">Accuracy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {reconciliation.byEmployee
                        .filter((e) => {
                          const q = listSearch.trim().toLowerCase();
                          return (
                            !q ||
                            e.employeeName.toLowerCase().includes(q) ||
                            e.employeeId.toLowerCase().includes(q)
                          );
                        })
                        .map((e, idx) => {
                          const barColor =
                            e.accuracyPct >= 80
                              ? "bg-emerald-500"
                              : e.accuracyPct >= 60
                              ? "bg-amber-500"
                              : "bg-rose-500";
                          return (
                            <tr
                              key={e.employeeId}
                              onClick={() => {
                                setEmpFilter(e.employeeId);
                                setStatusFilter("Flagged");
                                setDrawerPage(1);
                                setDrawerOpen(true);
                              }}
                              className="cursor-pointer transition-colors hover:bg-blue-50/50 dark:hover:bg-slate-800/40"
                            >
                              <td className="px-3 py-2.5 text-center font-mono text-[10.5px] text-slate-400">
                                {idx + 1}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="font-semibold text-[#1d4ed8] hover:underline dark:text-blue-400">
                                  {e.employeeName}
                                </div>
                                <div className="font-mono text-[10px] text-slate-400">
                                  {e.employeeId} •{" "}
                                  <span
                                    className={
                                      e.flaggedDays > 0
                                        ? "font-semibold text-rose-500"
                                        : "text-emerald-600"
                                    }
                                  >
                                    {e.flaggedDays} flagged
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatDuration(e.totalAdminHrs)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                                {formatDuration(e.totalSelfHrs)}
                              </td>
                              <td
                                className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums ${
                                  e.netVarianceHrs > 0
                                    ? "text-rose-600 dark:text-rose-400"
                                    : e.netVarianceHrs < 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-emerald-600 dark:text-emerald-400"
                                }`}
                              >
                                {formatSignedHours(e.netVarianceHrs)}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div
                                      className={`h-full rounded-full ${barColor}`}
                                      style={{ width: `${e.accuracyPct}%` }}
                                    />
                                  </div>
                                  <span className="w-9 text-right font-mono text-[11px] font-bold tabular-nums">
                                    {e.accuracyPct}%
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Right: Toggleable Salesforce-style Charts Side Panel */}
              {showCharts && (() => {
                const statusSeries = [
                  { label: "On Target", value: reconciliation.summary.matchCount, color: "#10b981" },
                  { label: "Extra Hours Logged", value: reconciliation.summary.overCount, color: "#f43f5e" },
                  { label: "Less Hours Logged", value: reconciliation.summary.underCount, color: "#f59e0b" },
                  { label: "Not Submitted", value: reconciliation.summary.missingEntryCount, color: "#f97316" },
                  { label: "No Biometric Punch", value: reconciliation.summary.missingPunchCount, color: "#6366f1" },
                ].filter((s) => s.value > 0);

                const palette = ["#2563eb", "#0ea5e9", "#10b981", "#f59e0b", "#6366f1", "#f43f5e", "#14b8a6", "#8b5cf6", "#64748b"];
                const hoursSeries = reconciliation.byEmployee.slice(0, 8).map((e, i) => ({
                  label: e.employeeName.split(" ")[0],
                  value: Math.round(e.totalAdminHrs),
                  color: palette[i % palette.length],
                }));
                const accuracySeries = reconciliation.byEmployee.slice(0, 8).map((e) => ({
                  label: e.employeeName.split(" ")[0],
                  value: e.accuracyPct,
                  color: e.accuracyPct >= 80 ? "#10b981" : e.accuracyPct >= 60 ? "#f59e0b" : "#f43f5e",
                }));

                const activeSeries =
                  chartMetric === "status"
                    ? statusSeries
                    : chartMetric === "hours"
                    ? hoursSeries
                    : accuracySeries;

                const totalVal = activeSeries.reduce((s, d) => s + d.value, 0) || 1;
                const maxVal = Math.max(1, ...activeSeries.map((d) => d.value));
                const centerLabel =
                  chartMetric === "status"
                    ? `${reconciliation.summary.matchRatePct}%`
                    : chartMetric === "hours"
                    ? `${Math.round(reconciliation.summary.totalAdminHrs)}h`
                    : `${reconciliation.summary.matchRatePct}%`;
                const centerSub =
                  chartMetric === "status"
                    ? "Match Rate"
                    : chartMetric === "hours"
                    ? "Admin Hrs"
                    : "Avg Match";

                // SVG Donut calculations
                const radius = 58;
                const circumference = 2 * Math.PI * radius;
                let cumulativeOffset = 0;

                return (
                  <aside className="flex flex-col overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
                    <div className="flex items-center justify-between border-b border-slate-200 bg-[#f8fafc] px-4 py-3 dark:border-slate-800 dark:bg-[#0f172a]">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                        Charts
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCharts(false)}
                        aria-label="Collapse charts panel"
                        className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col gap-4 p-4">
                      {/* Metric Selector */}
                      <select
                        value={chartMetric}
                        onChange={(e) => setChartMetric(e.target.value)}
                        aria-label="Select chart metric"
                        className="h-8 w-full rounded-[7px] border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="status">Variance by Status</option>
                        <option value="hours">Hours by Employee</option>
                        <option value="accuracy">Accuracy by Employee</option>
                      </select>

                      {/* Chart Display */}
                      <div
                        className="flex min-h-[180px] select-none items-center justify-center"
                        onMouseLeave={() => setHoveredChartLabel(null)}
                      >
                        {chartType === "donut" ? (() => {
                          const activeHovered = activeSeries.find(
                            (s) => s.label === hoveredChartLabel
                          );
                          const displayMain = activeHovered
                            ? chartMetric === "hours"
                              ? `${activeHovered.value}h`
                              : chartMetric === "accuracy"
                              ? `${activeHovered.value}%`
                              : String(activeHovered.value)
                            : centerLabel;
                          const displaySub = activeHovered
                            ? `${activeHovered.label}${
                                chartMetric === "status"
                                  ? ` (${Math.round((activeHovered.value / totalVal) * 100)}%)`
                                  : ""
                              }`
                            : centerSub;

                          return (
                            <div className="relative h-44 w-44">
                              <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
                                <circle
                                  cx="75"
                                  cy="75"
                                  r={radius}
                                  fill="none"
                                  stroke="#e2e8f0"
                                  strokeWidth="20"
                                />
                                {activeSeries.map((seg) => {
                                  const segLen = (seg.value / totalVal) * circumference;
                                  const dashOffset = -cumulativeOffset;
                                  cumulativeOffset += segLen;
                                  const isHovered = hoveredChartLabel === seg.label;
                                  const isDimmed = hoveredChartLabel !== null && !isHovered;
                                  return (
                                    <circle
                                      key={seg.label}
                                      cx="75"
                                      cy="75"
                                      r={radius}
                                      fill="none"
                                      stroke={seg.color}
                                      strokeWidth={isHovered ? "26" : "20"}
                                      strokeDasharray={`${segLen} ${circumference}`}
                                      strokeDashoffset={dashOffset}
                                      onMouseEnter={() => setHoveredChartLabel(seg.label)}
                                      style={{
                                        opacity: isDimmed ? 0.35 : 1,
                                        transition: "stroke-width 160ms ease, opacity 160ms ease",
                                        cursor: "pointer",
                                      }}
                                    />
                                  );
                                })}
                              </svg>
                              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
                                <span
                                  className="font-mono text-xl font-bold leading-none transition-colors"
                                  style={{ color: activeHovered?.color || undefined }}
                                >
                                  {displayMain}
                                </span>
                                <span className="mt-1 line-clamp-2 text-[9.5px] font-semibold leading-tight text-slate-500">
                                  {displaySub}
                                </span>
                              </div>
                            </div>
                          );
                        })() : chartType === "hbar" ? (
                          <div className="w-full space-y-2">
                            {activeSeries.map((d) => {
                              const isHovered = hoveredChartLabel === d.label;
                              const isDimmed = hoveredChartLabel !== null && !isHovered;
                              return (
                                <div
                                  key={d.label}
                                  onMouseEnter={() => setHoveredChartLabel(d.label)}
                                  className="cursor-pointer space-y-0.5 rounded-[4px] px-1 py-0.5 transition-opacity"
                                  style={{ opacity: isDimmed ? 0.4 : 1 }}
                                >
                                  <div className="flex justify-between text-[10.5px]">
                                    <span className="truncate font-medium text-slate-600 dark:text-slate-300">
                                      {d.label}
                                    </span>
                                    <span className="font-mono font-bold">
                                      {chartMetric === "hours"
                                        ? `${d.value}h`
                                        : chartMetric === "accuracy"
                                        ? `${d.value}%`
                                        : d.value}
                                    </span>
                                  </div>
                                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div
                                      className="h-full rounded-full transition-all"
                                      style={{
                                        width: `${Math.round((d.value / maxVal) * 100)}%`,
                                        backgroundColor: d.color,
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex h-40 w-full items-end gap-1.5 pt-4">
                            {activeSeries.map((d) => {
                              const isHovered = hoveredChartLabel === d.label;
                              const isDimmed = hoveredChartLabel !== null && !isHovered;
                              return (
                                <div
                                  key={d.label}
                                  onMouseEnter={() => setHoveredChartLabel(d.label)}
                                  title={`${d.label}: ${d.value}`}
                                  className="flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1 transition-opacity"
                                  style={{ opacity: isDimmed ? 0.4 : 1 }}
                                >
                                  <span className="font-mono text-[9px] font-bold text-slate-600 dark:text-slate-300">
                                    {chartMetric === "hours"
                                      ? d.value
                                      : chartMetric === "accuracy"
                                      ? `${d.value}%`
                                      : d.value}
                                  </span>
                                  <div
                                    className="w-full max-w-8 rounded-t-[4px] transition-all"
                                    style={{
                                      height: `${Math.max(6, Math.round((d.value / maxVal) * 100))}%`,
                                      backgroundColor: d.color,
                                    }}
                                  />
                                  <span className="w-full truncate text-center text-[9px] text-slate-500">
                                    {d.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Display As (Chart Type Switcher) */}
                      <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <Settings2 className="h-3 w-3" />
                          <span>Display As</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: "donut", label: "Donut" },
                            { id: "hbar", label: "H-Bar" },
                            { id: "vbar", label: "V-Bar" },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setChartType(opt.id)}
                              className={`cursor-pointer rounded-[6px] border py-1.5 text-[10.5px] font-semibold transition-colors ${
                                chartType === opt.id
                                  ? "border-[#2563eb] bg-[#eff6ff] text-[#1d4ed8] dark:bg-blue-950/60 dark:text-blue-300"
                                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Compact Interactive Legend */}
                      {chartType === "donut" && (
                        <ul
                          className="space-y-1 border-t border-slate-100 pt-3 text-[11px] dark:border-slate-800"
                          onMouseLeave={() => setHoveredChartLabel(null)}
                        >
                          {activeSeries.map((s) => {
                            const isHovered = hoveredChartLabel === s.label;
                            return (
                              <li
                                key={s.label}
                                onMouseEnter={() => setHoveredChartLabel(s.label)}
                                className={`flex cursor-pointer items-center justify-between rounded-[6px] px-1.5 py-1 transition-colors ${
                                  isHovered
                                    ? "bg-slate-100 dark:bg-slate-800"
                                    : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                }`}
                              >
                                <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                                  <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                    style={{ backgroundColor: s.color }}
                                  />
                                  <span className={isHovered ? "font-semibold text-slate-900 dark:text-white" : ""}>
                                    {s.label}
                                  </span>
                                </span>
                                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                  {chartMetric === "hours"
                                    ? `${s.value}h`
                                    : chartMetric === "accuracy"
                                    ? `${s.value}%`
                                    : s.value}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </aside>
                );
              })()}
            </div>

            {/* Right-Side Slide-Over Drawer for Daily Comparison (no clutter on main page!) */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
              <SheetContent
                side="right"
                className="flex w-full max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-[680px]"
              >
                <SheetHeader className="border-b border-slate-200 px-5 py-4 pr-12 dark:border-slate-800">
                  <SheetTitle className="text-sm font-bold">
                    {empFilter === "All"
                      ? `All Employees — Daily Comparison (${monthLabel})`
                      : `${safeEmployees.find((e) => e.id === empFilter)?.name || empFilter} — Daily Comparison`}
                  </SheetTitle>
                  <SheetDescription className="text-xs">
                    Showing {filteredRows.length} row(s) • Tolerance ±{RECONCILIATION_TOLERANCE_MINUTES}m
                  </SheetDescription>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[160px] flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={search}
                        onChange={(e) => {
                          setSearch(e.target.value);
                          setDrawerPage(1);
                        }}
                        placeholder="Search date or employee..."
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setDrawerPage(1);
                      }}
                      className="h-8 rounded-[8px] border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="Flagged">Flagged Only</option>
                      <option value="All">All Days</option>
                      <option value="Match">Match</option>
                      <option value="Over-reported">Over-reported</option>
                      <option value="Under-reported">Under-reported</option>
                      <option value="Missing Entry">Missing Entry</option>
                      <option value="Missing Punch">Missing Punch</option>
                    </select>
                  </div>
                </SheetHeader>

                <div className="flex-1 overflow-auto">
                  {filteredRows.length === 0 ? (
                    <p className="px-5 py-14 text-center text-xs text-slate-400">
                      No matching records for this filter.
                    </p>
                  ) : (
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0f172a]">
                        <tr className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500 dark:border-slate-800">
                          <th className="px-4 py-2.5">Date</th>
                          {empFilter === "All" && <th className="px-3 py-2.5">Employee</th>}
                          <th className="px-3 py-2.5">Admin</th>
                          <th className="px-3 py-2.5">Self</th>
                          <th className="px-3 py-2.5 text-right">Variance</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredRows
                          .slice((drawerPage - 1) * PAGE_SIZE, drawerPage * PAGE_SIZE)
                          .map((r) => (
                            <tr key={r.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold">
                                {r.date}
                              </td>
                              {empFilter === "All" && (
                                <td className="px-3 py-2.5">
                                  <div className="font-semibold">{r.employeeName}</div>
                                </td>
                              )}
                              <td className="px-3 py-2.5 font-mono text-[11px]">
                                {r.admin ? formatDuration(r.adminHours) : "—"}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-[#2563eb] dark:text-blue-400">
                                {r.self ? formatDuration(r.selfHours) : "—"}
                              </td>
                              <td
                                className={`px-3 py-2.5 text-right font-mono text-[11px] font-bold ${
                                  r.status === "Match"
                                    ? "text-emerald-600"
                                    : r.varianceMinutes > 0
                                    ? "text-rose-600"
                                    : "text-amber-600"
                                }`}
                              >
                                {formatSignedMins(r.varianceMinutes)}
                              </td>
                              <td className="px-4 py-2.5">
                                <span
                                  className={`inline-block rounded-[5px] border px-2 py-0.5 text-[10px] font-bold ${
                                    STATUS_STYLE[r.status] || ""
                                  }`}
                                >
                                  {r.status}
                                </span>
                                {discrepancyNotes?.[`${r.employeeId}|${r.date}`]?.note && (
                                  <div
                                    className="mt-1 max-w-[180px] truncate text-[10px] text-slate-500"
                                    title={discrepancyNotes[`${r.employeeId}|${r.date}`].note}
                                  >
                                    Note: {discrepancyNotes[`${r.employeeId}|${r.date}`].note}
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Pagination Footer */}
                {filteredRows.length > PAGE_SIZE && (
                  <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs dark:border-slate-800">
                    <span className="text-slate-500">
                      Page {drawerPage} of {Math.ceil(filteredRows.length / PAGE_SIZE)}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={drawerPage === 1}
                        onClick={() => setDrawerPage((p) => Math.max(1, p - 1))}
                      >
                        Prev
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={drawerPage * PAGE_SIZE >= filteredRows.length}
                        onClick={() => setDrawerPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </SheetContent>
            </Sheet>
          </>
        ) : (
          /* UPLOAD ACTUALS TAB */
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "Active Employees", value: safeEmployees.length, Icon: Users },
                { label: "Admin Punch Records", value: safeRecords.length, Icon: Database },
                { label: "Employee Self-Entries", value: safeSelfEntries.length, Icon: FileSpreadsheet },
                { label: "Admin Uploads", value: safeUploads.length, Icon: History },
              ].map(({ label, value, Icon }) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-[12px] border border-[#c7d2fe]/80 bg-white/95 p-4 shadow-[var(--shadow-sm)] dark:border-[#334155] dark:bg-[#1e293b]/95"
                >
                  <div>
                    <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      {label}
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                      {value}
                    </div>
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--primary-soft)] text-[var(--primary-text)]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
              ))}
            </div>

            <section className="overflow-hidden rounded-[12px] border border-[#bfdbfe] bg-white/95 shadow-[var(--shadow-md)] dark:border-[#334155] dark:bg-[#1e293b]/95">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[#0f172a] dark:bg-[#0b1220] px-5 py-3.5 text-white">
                <div>
                  <h2 className="text-sm font-bold">
                    Upload Actual Punch Report (.csv / .xlsx / .xls)
                  </h2>
                  <p className="text-[11px] text-white/80">
                    Required columns: EmpID, Date, First, Last (EmpName, Department, Location optional)
                  </p>
                </div>

                <div className="inline-flex rounded-[8px] bg-white/15 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportMode("merge")}
                    className={`cursor-pointer rounded-[6px] px-3 py-1 font-semibold transition-colors ${
                      importMode === "merge"
                        ? "bg-white text-[#1d4ed8]"
                        : "text-white/85 hover:text-white"
                    }`}
                  >
                    Merge
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("replace")}
                    className={`cursor-pointer rounded-[6px] px-3 py-1 font-semibold transition-colors ${
                      importMode === "replace"
                        ? "bg-white text-[#1d4ed8]"
                        : "text-white/85 hover:text-white"
                    }`}
                  >
                    Replace All
                  </button>
                </div>
              </div>

              <div className="p-5">
                {uploadError && (
                  <div className="mb-4 flex items-center gap-2 rounded-[8px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) processFile(file);
                  }}
                  className="hidden"
                  aria-label="Upload attendance CSV or Excel file"
                />

                {!preview ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed px-6 py-12 text-center transition-colors ${
                      dragActive
                        ? "border-[var(--primary)] bg-[var(--primary-soft)]/50"
                        : "border-[#bfdbfe] bg-[var(--bg-canvas)]/60 hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]/25 dark:border-[#334155]"
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary-text)]">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                      Drag &amp; drop your CSV or Excel file here
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Publishing automatically recalculates variance against employee self-entries
                    </p>
                    <Button type="button" size="sm" className="mt-4">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Choose File</span>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
                      <div>
                        <div className="font-bold text-emerald-900 dark:text-emerald-200">
                          Ready to publish: {preview.fileName}
                        </div>
                        <div className="mt-0.5 text-emerald-800/80 dark:text-emerald-300/80">
                          Detected <strong>{preview.summary.rowCount}</strong> records across{" "}
                          <strong>{preview.summary.empCount}</strong> employees ({preview.summary.firstDate} to {preview.summary.lastDate}) • Mode:{" "}
                          <strong className="uppercase">{importMode}</strong>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreview(null)}
                        >
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handlePublishUpload}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Confirm &amp; Publish</span>
                        </Button>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-[10px] border border-[var(--border-subtle)]">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[10.5px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                            <th className="px-3 py-2">Emp ID</th>
                            <th className="px-3 py-2">Name</th>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">First</th>
                            <th className="px-3 py-2">Last</th>
                            <th className="px-3 py-2">Net Hrs</th>
                            <th className="px-3 py-2">Type</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {preview.records.slice(0, 12).map((r) => {
                            const emp = preview.employees.find(
                              (e) => e.id === r.employeeId
                            );
                            return (
                              <tr key={r.id}>
                                <td className="px-3 py-2 font-mono">{r.employeeId}</td>
                                <td className="px-3 py-2 font-medium">
                                  {emp?.name || r.employeeId}
                                </td>
                                <td className="px-3 py-2 font-mono">{r.date}</td>
                                <td className="px-3 py-2 font-mono">
                                  {r.firstPunch || r.startTime}
                                </td>
                                <td className="px-3 py-2 font-mono">
                                  {r.lastPunch || r.endTime}
                                </td>
                                <td className="px-3 py-2 font-mono font-bold">
                                  {r.netHours}h
                                </td>
                                <td className="px-3 py-2">{r.entryType}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-[12px] border border-[#c7d2fe]/80 bg-white/95 shadow-[var(--shadow-sm)] dark:border-[#334155] dark:bg-[#1e293b]/95">
              <div className="border-b border-[var(--border-subtle)] px-5 py-3">
                <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                  Upload History ({safeUploads.length})
                </h2>
              </div>
              {safeUploads.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                  No custom CSV / Excel uploads yet. Currently comparing against the default November 2026 report.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[10.5px] font-bold uppercase text-[var(--text-secondary)]">
                        <th className="px-4 py-2">File Name</th>
                        <th className="px-4 py-2">Date Range</th>
                        <th className="px-4 py-2">Employees</th>
                        <th className="px-4 py-2">Records</th>
                        <th className="px-4 py-2">Mode</th>
                        <th className="px-4 py-2">Uploaded At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {safeUploads.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-2.5 font-medium">{u.fileName}</td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
                            {u.firstDate} – {u.lastDate}
                          </td>
                          <td className="px-4 py-2.5 font-mono">{u.empCount}</td>
                          <td className="px-4 py-2.5 font-mono font-semibold">{u.rowCount}</td>
                          <td className="px-4 py-2.5">
                            <span className="rounded bg-[var(--primary-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--primary-text)]">
                              {u.mode}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
                            {u.uploadedAt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
