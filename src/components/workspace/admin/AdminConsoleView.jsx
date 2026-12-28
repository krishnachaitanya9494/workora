"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileSpreadsheet,
  History,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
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
import { useLocalStorage } from "@/lib/storage";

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
  const [records, setRecords] = useLocalStorage(STORAGE_KEYS.RECORDS, null);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Upload & preview state
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [importMode, setImportMode] = useState("merge"); // "merge" | "replace"
  const [preview, setPreview] = useState(null); // { fileName, employees, records, summary }
  const [uploadError, setUploadError] = useState("");
  const [toast, setToast] = useState("");

  const safeEmployees =
    Array.isArray(employees) && employees.length > 0 ? employees : PUNCH_EMPLOYEES;
  const safeRecords = Array.isArray(records) ? records : buildPunchTimeRecords();
  const safeUploads = Array.isArray(uploads) ? uploads : [];

  const manualCount = safeRecords.filter(
    (r) =>
      !String(r.id || "").startsWith("PUNCH-") &&
      !String(r.id || "").startsWith("IMP-")
  ).length;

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
      // Merge employees by ID
      const empMap = new Map(safeEmployees.map((e) => [e.id, e]));
      preview.employees.forEach((e) => empMap.set(e.id, e));
      setEmployees(Array.from(empMap.values()));

      // Merge records by employeeId + date (new upload wins for same date)
      const recMap = new Map(
        safeRecords.map((r) => [`${r.employeeId}|${r.date}`, r])
      );
      preview.records.forEach((r) => recMap.set(`${r.employeeId}|${r.date}`, r));
      setRecords(Array.from(recMap.values()));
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
      `Published ${preview.summary.rowCount} records (${preview.summary.empCount} employees) using ${importMode} mode.`
    );
    setPreview(null);
  };

  const handleResetToDefault = () => {
    const ok = window.confirm(
      "Reset Workora back to the default November 2026 report (9 employees, 162 punch rows)?"
    );
    if (!ok) return;
    setEmployees(PUNCH_EMPLOYEES);
    setRecords(buildPunchTimeRecords());
    setPreview(null);
    flash("Restored default November 2026 punch report.");
  };

  if (!sessionLoaded) {
    return (
      <div className="p-6">
        <div className="mx-auto h-64 max-w-md animate-pulse rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  // Signed-out: Admin Login Screen
  if (!session) {
    return (
      <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-[#dbeafe] via-[#e0e7ff] to-[#ccfbf1] p-4 dark:from-[#0f172a] dark:via-[#1e1b4b] dark:to-[#042f2e]">
        <div className="w-full max-w-md overflow-hidden rounded-[14px] border border-[#c7d2fe] bg-white/95 shadow-xl dark:border-[#334155] dark:bg-[#1e293b]/95">
          <div className="bg-gradient-to-r from-[#1d4ed8] via-[#4f46e5] to-[#0f766e] px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white/15">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold">Admin Console</h1>
                <p className="text-xs text-white/80">
                  Sign in to upload &amp; publish attendance CSV / Excel reports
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
                placeholder="admin@costaffglobal.com"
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
              <span>Sign In to Admin Console</span>
            </Button>

            {/* Demo credential helper */}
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

  // Signed-in: Admin Upload & Data Management Console
  return (
    <div className="min-h-full bg-gradient-to-br from-[#dbeafe] via-[#e0e7ff] to-[#ccfbf1] text-[var(--text-primary)] dark:from-[#0f172a] dark:via-[#1e1b4b] dark:to-[#042f2e]">
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-[#2563eb] via-[#6366f1] to-[#14b8a6]"
      />

      {/* Top Admin Header Bar */}
      <div className="border-b border-[#bfdbfe]/80 bg-white/85 dark:border-[#334155] dark:bg-[#111827]/85">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#2563eb] via-[#4f46e5] to-[#0d9488] text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[var(--text-primary)]">
                Admin Data Upload Console
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Signed in as{" "}
                <strong className="font-mono text-[var(--text-secondary)]">
                  {session.email}
                </strong>{" "}
                • Local demo session
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/time-sheets">
                <span>View Timesheets</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={handleResetToDefault}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Default</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>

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

        {/* Current Dataset Summary KPIs */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Active Employees", value: safeEmployees.length, Icon: Users },
            { label: "Total Punch Records", value: safeRecords.length, Icon: Database },
            { label: "Manual Entries", value: manualCount, Icon: FileSpreadsheet },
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

        {/* Upload Zone Card */}
        <section className="overflow-hidden rounded-[12px] border border-[#bfdbfe] bg-white/95 shadow-[var(--shadow-md)] dark:border-[#334155] dark:bg-[#1e293b]/95">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-gradient-to-r from-[#1d4ed8] via-[#4f46e5] to-[#0f766e] px-5 py-3.5 text-white">
            <div>
              <h2 className="text-sm font-bold">
                Upload First &amp; Last Record Report (.csv / .xlsx / .xls)
              </h2>
              <p className="text-[11px] text-white/80">
                Required columns: EmpID, Date, First, Last (EmpName, Department, Location optional)
              </p>
            </div>

            {/* Merge vs Replace mode toggle */}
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
                  or click to browse • Supports title banner rows and Excel serial dates/times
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
                      Detected <strong>{preview.summary.rowCount}</strong> punch records across{" "}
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

                {/* Preview Table (first 12 rows) */}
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
                {preview.records.length > 12 && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Showing first 12 of {preview.records.length} records.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Upload History Table */}
        <section className="overflow-hidden rounded-[12px] border border-[#c7d2fe]/80 bg-white/95 shadow-[var(--shadow-sm)] dark:border-[#334155] dark:bg-[#1e293b]/95">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
              Upload History ({safeUploads.length})
            </h2>
          </div>

          {safeUploads.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
              No custom CSV / Excel uploads yet. Currently displaying the default November 2026 report.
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
                      <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                        {u.fileName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {u.firstDate} – {u.lastDate}
                      </td>
                      <td className="px-4 py-2.5 font-mono">{u.empCount}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold">
                        {u.rowCount}
                      </td>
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
      </main>
    </div>
  );
}
