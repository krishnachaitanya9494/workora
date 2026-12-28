"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid3x3,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  ATTENDANCE_STORAGE_KEYS,
  computeAttendanceDashboardKpis,
  exportAttendanceCsv,
  generateMonthAttendanceRecords,
  getWeekDays,
  toDateKey,
} from "@/lib/attendanceDomain";
import { useLocalStorage } from "@/lib/storage";
import AttendanceDashboard from "./AttendanceDashboard";
import AttendanceDetailDrawer from "./AttendanceDetailDrawer";
import AttendanceFilters from "./AttendanceFilters";
import AttendanceMonthView from "./AttendanceMonthView";
import AttendanceWeekView from "./AttendanceWeekView";
import EmployeeAttendanceGrid from "./EmployeeAttendanceGrid";

const DEFAULT_PREFS = { viewMode: "month", groupBy: "client" };

export default function AttendanceCalendar() {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [records, setRecords, recordsLoaded] = useLocalStorage(
    ATTENDANCE_STORAGE_KEYS.RECORDS,
    null
  );
  const [prefs, setPrefs] = useLocalStorage(
    ATTENDANCE_STORAGE_KEYS.PREFS,
    DEFAULT_PREFS
  );

  const [anchorDate, setAnchorDate] = useState(() => new Date(2026, 10, 23));
  const [selectedDateKey, setSelectedDateKey] = useState("2026-11-23");
  const [activeRecordId, setActiveRecordId] = useState(null);
  const [toast, setToast] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [client, setClient] = useState("All");
  const [project, setProject] = useState("All");
  const [location, setLocation] = useState("All");
  const [department, setDepartment] = useState("All");
  const [status, setStatus] = useState("All");

  const viewMode = prefs?.viewMode || "month";
  const groupBy = prefs?.groupBy || "client";
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();

  // Seed deterministic demo attendance records ONLY after localStorage hydrates
  useEffect(() => {
    if (!recordsLoaded) return;
    if (records === null) {
      setRecords(generateMonthAttendanceRecords(today.getFullYear(), today.getMonth()));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordsLoaded, records]);

  // Also ensure records exist when navigating to a different month
  useEffect(() => {
    if (!recordsLoaded || !Array.isArray(records)) return;
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
    const hasMonth = records.some((r) => r.date && r.date.startsWith(prefix));
    if (!hasMonth) {
      const more = generateMonthAttendanceRecords(year, month);
      setRecords((prev) => [...(Array.isArray(prev) ? prev : []), ...more]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month, recordsLoaded]);

  const safeRecords = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records]
  );

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? "" : prev)), 3000);
  };

  // Dropdown options from live records
  const clients = useMemo(
    () => [...new Set(safeRecords.map((r) => r.client).filter(Boolean))].sort(),
    [safeRecords]
  );
  const projects = useMemo(() => {
    const base =
      client === "All"
        ? safeRecords
        : safeRecords.filter((r) => r.client === client);
    return [...new Set(base.map((r) => r.project).filter(Boolean))].sort();
  }, [safeRecords, client]);
  const locations = useMemo(
    () => [...new Set(safeRecords.map((r) => r.location).filter(Boolean))].sort(),
    [safeRecords]
  );
  const departments = useMemo(
    () => [...new Set(safeRecords.map((r) => r.department).filter(Boolean))].sort(),
    [safeRecords]
  );

  // Filter logic
  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return safeRecords.filter((r) => {
      if (client !== "All" && r.client !== client) return false;
      if (project !== "All" && r.project !== project) return false;
      if (location !== "All" && r.location !== location) return false;
      if (department !== "All" && r.department !== department) return false;
      if (status !== "All" && r.status !== status) return false;
      if (
        q &&
        !`${r.employeeName} ${r.employeeId} ${r.client} ${r.project}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [safeRecords, search, client, project, location, department, status]);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const monthRecords = useMemo(
    () => filteredRecords.filter((r) => r.date.startsWith(monthPrefix)),
    [filteredRecords, monthPrefix]
  );

  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);

  // KPIs reflect selected date (defaults to today) across unfiltered-by-status records
  const kpiBaseRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return safeRecords.filter((r) => {
      if (client !== "All" && r.client !== client) return false;
      if (project !== "All" && r.project !== project) return false;
      if (location !== "All" && r.location !== location) return false;
      if (department !== "All" && r.department !== department) return false;
      if (
        q &&
        !`${r.employeeName} ${r.employeeId} ${r.client} ${r.project}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [safeRecords, search, client, project, location, department]);

  const kpis = useMemo(
    () => computeAttendanceDashboardKpis(kpiBaseRecords, selectedDateKey),
    [kpiBaseRecords, selectedDateKey]
  );

  const activeRecord = useMemo(
    () => safeRecords.find((r) => r.id === activeRecordId) || null,
    [safeRecords, activeRecordId]
  );

  const handleNavigate = (dir) => {
    if (viewMode === "week") {
      setAnchorDate(
        new Date(year, month, anchorDate.getDate() + dir * 7)
      );
    } else {
      setAnchorDate(new Date(year, month + dir, 1));
    }
  };

  const handleToday = () => {
    const now = new Date();
    setAnchorDate(now);
    setSelectedDateKey(toDateKey(now));
  };

  const handleResetFilters = () => {
    setSearch("");
    setClient("All");
    setProject("All");
    setLocation("All");
    setDepartment("All");
    setStatus("All");
  };

  const handleExport = () => {
    const exportRows =
      viewMode === "week"
        ? filteredRecords.filter((r) =>
            weekDays.some((d) => d.dateKey === r.date)
          )
        : monthRecords;
    if (exportRows.length === 0) {
      flash("No matching attendance records to export.");
      return;
    }
    exportAttendanceCsv(exportRows, `attendance-${viewMode}`);
    flash(`Exported ${exportRows.length} attendance record(s) to CSV.`);
  };

  const handleRequestRegularization = (recordId, reason) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) =>
        r.id === recordId
          ? {
              ...r,
              status: "Pending Verification",
              regularizationHistory: [
                {
                  id: `reg-${Date.now()}`,
                  status: "Pending",
                  reason,
                  submittedAt: new Date().toLocaleString(),
                },
                ...(r.regularizationHistory || []),
              ],
              activityHistory: [
                {
                  id: `act-${Date.now()}`,
                  action: "Regularization requested",
                  actor: r.employeeName,
                  time: new Date().toLocaleString(),
                },
                ...(r.activityHistory || []),
              ],
            }
          : r
      )
    );
    flash("Regularization request saved locally (demo).");
  };

  const handleAddComment = (recordId, text) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) =>
        r.id === recordId
          ? {
              ...r,
              managerComments: text,
              activityHistory: [
                {
                  id: `act-${Date.now()}`,
                  action: "Manager comment added",
                  actor: "Operations Manager",
                  time: new Date().toLocaleString(),
                },
                ...(r.activityHistory || []),
              ],
            }
          : r
      )
    );
    flash("Comment saved locally.");
  };

  const handleVerifyRecord = (recordId) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) =>
        r.id === recordId
          ? {
              ...r,
              status: "Present",
              missingPunch: false,
              clockOut: r.clockOut === "—" ? r.scheduledEnd : r.clockOut,
              activityHistory: [
                {
                  id: `act-${Date.now()}`,
                  action: "Verified locally (demo)",
                  actor: "Operations Manager",
                  time: new Date().toLocaleString(),
                },
                ...(r.activityHistory || []),
              ],
            }
          : r
      )
    );
    flash("Attendance record marked Present locally (demo).");
  };

  const dateRangeLabel =
    viewMode === "week"
      ? `${weekDays[0].shortLabel} – ${weekDays[6].shortLabel}, ${weekDays[6].date.getFullYear()}`
      : anchorDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Header */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
          <div className="space-y-1">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]"
            >
              <Link href="/my-access" className="hover:text-[var(--primary-text)]">
                Time Management
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-[var(--text-primary)]">
                Attendance Calendar
              </span>
            </nav>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Attendance Management
              </h1>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
                Demo Data • Saved Locally
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Costaff Global • Client-specific shifts, weekly offs, holidays,
              overnight boundaries &amp; punctuality tracking.
            </p>
          </div>

          {/* Unified View Switcher */}
          <div
            role="tablist"
            aria-label="Attendance views"
            className="inline-flex rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
          >
            {[
              { id: "month", label: "Month", Icon: CalendarDays },
              { id: "week", label: "Week", Icon: CalendarRange },
              { id: "grid", label: "Employee Grid", Icon: Grid3x3 },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={viewMode === id}
                onClick={() => setPrefs((p) => ({ ...(p || DEFAULT_PREFS), viewMode: id }))}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                  viewMode === id
                    ? "bg-[var(--bg-surface)] text-[var(--primary-text)] shadow-[var(--shadow-xs)] font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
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

        {/* Clickable KPI Cards */}
        <AttendanceDashboard
          kpis={kpis}
          activeStatusFilter={status}
          onSelectStatus={setStatus}
          dateLabel={selectedDateKey}
        />

        {/* Calendar Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleToday}>
              Today
            </Button>
            <div className="inline-flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => handleNavigate(-1)}
                aria-label="Previous period"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-l-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="border-x border-[var(--border-subtle)] px-3 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                {dateRangeLabel}
              </span>
              <button
                type="button"
                onClick={() => handleNavigate(1)}
                aria-label="Next period"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-r-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <span className="text-[11px] text-[var(--text-muted)]">
            Showing KPIs for <strong className="font-mono text-[var(--text-primary)]">{selectedDateKey}</strong>
          </span>
        </div>

        {/* Filter Bar */}
        <AttendanceFilters
          search={search}
          onSearchChange={setSearch}
          client={client}
          onClientChange={setClient}
          clients={clients}
          project={project}
          onProjectChange={setProject}
          projects={projects}
          location={location}
          onLocationChange={setLocation}
          locations={locations}
          department={department}
          onDepartmentChange={setDepartment}
          departments={departments}
          status={status}
          onStatusChange={setStatus}
          viewMode={viewMode}
          groupBy={groupBy}
          onGroupByChange={(g) => setPrefs((p) => ({ ...(p || DEFAULT_PREFS), groupBy: g }))}
          onReset={handleResetFilters}
          onExport={handleExport}
        />

        {/* Active View Content */}
        {!recordsLoaded ? (
          <div className="h-80 animate-pulse rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : (
          <>
            {viewMode === "month" && (
              <AttendanceMonthView
                year={year}
                month={month}
                records={monthRecords}
                selectedDateKey={selectedDateKey}
                onSelectDate={setSelectedDateKey}
                onOpenRecord={(rec) => setActiveRecordId(rec.id)}
              />
            )}

            {viewMode === "week" && (
              <AttendanceWeekView
                weekDays={weekDays}
                records={filteredRecords}
                onOpenRecord={(rec) => setActiveRecordId(rec.id)}
              />
            )}

            {viewMode === "grid" && (
              <EmployeeAttendanceGrid
                year={year}
                month={month}
                records={monthRecords}
                groupBy={groupBy}
                onOpenRecord={(rec) => setActiveRecordId(rec.id)}
              />
            )}
          </>
        )}
      </main>

      <AttendanceDetailDrawer
        open={Boolean(activeRecord)}
        onOpenChange={(open) => !open && setActiveRecordId(null)}
        record={activeRecord}
        onRequestRegularization={handleRequestRegularization}
        onAddComment={handleAddComment}
        onVerifyRecord={handleVerifyRecord}
      />
    </div>
  );
}
