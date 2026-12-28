"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Eye,
  MoreHorizontal,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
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
  buildInitialTeamTimesheets,
  exportTeamTimesheetsCsv,
  formatHours,
  STAFFING_COMPANY,
  TS_STORAGE_KEYS,
} from "@/lib/timesheetDomain";
import { useLocalStorage } from "@/lib/storage";
import TimesheetDetailDrawer from "./TimesheetDetailDrawer";
import TimesheetStatusBadge from "./TimesheetStatusBadge";

const PAGE_SIZE = 6;

const DEFAULT_COLUMNS = {
  employeeId: true,
  client: true,
  project: true,
  workLocation: true,
  period: true,
  regularHours: true,
  overtimeHours: true,
  totalHours: true,
  submissionDate: true,
  status: true,
};

const COLUMN_LABELS = {
  employeeId: "Employee ID",
  client: "Client",
  project: "Project",
  workLocation: "Location",
  period: "Period",
  regularHours: "Regular",
  overtimeHours: "Overtime",
  totalHours: "Total",
  submissionDate: "Submitted",
  status: "Status",
};

export default function TeamTimesheetsView({
  title = "Team Timesheets",
  subtitle = "Monitor employee timesheets across Costaff Global client deployments.",
}) {
  const [records, setRecords, recordsLoaded] = useLocalStorage(
    TS_STORAGE_KEYS.TEAM_TIMESHEETS,
    null
  );
  const hydrated = recordsLoaded;

  // Filters & sorting
  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState("All");
  const [projectFilter, setProjectFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("employeeName");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  // Selection, visibility, detail drawer
  const [selectedIds, setSelectedIds] = useState([]);
  const [visibleCols, setVisibleCols] = useState(DEFAULT_COLUMNS);
  const [detailRecord, setDetailRecord] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!recordsLoaded) return;
    if (records === null) {
      setRecords(buildInitialTeamTimesheets(new Date()));
    }
  }, [recordsLoaded, records, setRecords]);

  const safeRecords = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records]
  );

  const clientOptions = useMemo(
    () => [...new Set(safeRecords.map((r) => r.client).filter(Boolean))],
    [safeRecords]
  );
  const projectOptions = useMemo(() => {
    const base =
      clientFilter === "All"
        ? safeRecords
        : safeRecords.filter((r) => r.client === clientFilter);
    return [...new Set(base.map((r) => r.project).filter(Boolean))];
  }, [safeRecords, clientFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return safeRecords
      .filter((r) => {
        if (clientFilter !== "All" && r.client !== clientFilter) return false;
        if (projectFilter !== "All" && r.project !== projectFilter) return false;
        if (statusFilter !== "All" && r.status !== statusFilter) return false;
        if (
          q &&
          !`${r.employeeName} ${r.employeeId} ${r.client} ${r.project} ${r.workLocation}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const av = a[sortBy] ?? "";
        const bv = b[sortBy] ?? "";
        if (typeof av === "number" && typeof bv === "number") {
          return sortDir === "asc" ? av - bv : bv - av;
        }
        return sortDir === "asc"
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
  }, [safeRecords, search, clientFilter, projectFilter, statusFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // KPI metrics
  const kpis = useMemo(
    () => [
      { label: "Employees", value: safeRecords.length, tone: "text-[var(--text-primary)]" },
      {
        label: "Submitted",
        value: safeRecords.filter((r) => r.status === "Submitted").length,
        tone: "text-[var(--status-submitted-text)]",
      },
      {
        label: "Pending",
        value: safeRecords.filter((r) => r.status === "Pending").length,
        tone: "text-[var(--status-pending-text)]",
      },
      {
        label: "Approved",
        value: safeRecords.filter((r) => r.status === "Approved").length,
        tone: "text-[var(--status-approved-text)]",
      },
      {
        label: "Rejected",
        value: safeRecords.filter((r) => r.status === "Rejected").length,
        tone: "text-[var(--status-rejected-text)]",
      },
      {
        label: "Missing",
        value: safeRecords.filter((r) => r.status === "Missing").length,
        tone: "text-[var(--status-rejected-text)]",
      },
    ],
    [safeRecords]
  );

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
  };

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allOnPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id));

  const toggleAllOnPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !pageRows.some((r) => r.id === id))
      );
    } else {
      setSelectedIds((prev) => [
        ...new Set([...prev, ...pageRows.map((r) => r.id)]),
      ]);
    }
  };

  const handleRequestCorrection = (row) => {
    setRecords((prev) =>
      (Array.isArray(prev) ? prev : []).map((item) =>
        item.id === row.id
          ? {
              ...item,
              status: "Pending",
              activity: [
                {
                  id: `act-${Date.now()}`,
                  action: "Marked for correction review",
                  actor: "Staffing Operations",
                  time: new Date().toLocaleString(),
                },
                ...(item.activity || []),
              ],
            }
          : item
      )
    );
    setNotice(`Correction review note logged for ${row.employeeName}.`);
    setTimeout(() => setNotice(""), 3000);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    clientFilter !== "All" ||
    projectFilter !== "All" ||
    statusFilter !== "All";

  const resetFilters = () => {
    setSearch("");
    setClientFilter("All");
    setProjectFilter("All");
    setStatusFilter("All");
    setPage(1);
  };

  const visibleColCount =
    3 + Object.values(visibleCols).filter(Boolean).length;

  const handleExport = () => {
    const exportRows =
      selectedIds.length > 0
        ? safeRecords.filter((r) => selectedIds.includes(r.id))
        : filtered;
    if (exportRows.length === 0) {
      setNotice("No matching records to export.");
      setTimeout(() => setNotice(""), 3000);
      return;
    }
    exportTeamTimesheetsCsv(exportRows);
    setNotice(`Exported ${exportRows.length} timesheet record(s) to CSV.`);
    setTimeout(() => setNotice(""), 3000);
  };

  const selectClass =
    "h-9 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20";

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
                {title}
              </span>
            </nav>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {STAFFING_COMPANY.name} • {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4" />
              <span>
                Export CSV{selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
              </span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-4 p-4 md:p-6">
        {notice && (
          <div
            role="status"
            className="rounded-[8px] border border-[var(--status-submitted-border)] bg-[var(--status-submitted-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-submitted-text)]"
          >
            {notice}
          </div>
        )}

        {/* Compact KPI Strip */}
        <section
          aria-label="Team timesheet summary counts"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        >
          {kpis.map((k) => (
            <div
              key={k.label}
              className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-xs)]"
            >
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {k.label}
              </div>
              <div className={`mt-1 font-mono text-xl font-semibold tabular-nums ${k.tone}`}>
                {k.value}
              </div>
            </div>
          ))}
        </section>

        {/* Filter & Column Controls Toolbar */}
        <section className="flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-xs)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, ID, client, location..."
                aria-label="Search team timesheets"
                className="h-9 w-60 pl-8 text-xs"
              />
            </div>

            <select
              value={clientFilter}
              aria-label="Filter by client"
              onChange={(e) => {
                setClientFilter(e.target.value);
                setProjectFilter("All");
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Clients</option>
              {clientOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={projectFilter}
              aria-label="Filter by project"
              onChange={(e) => {
                setProjectFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Projects</option>
              {projectOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              aria-label="Filter by status"
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Statuses</option>
              {["Draft", "Submitted", "Pending", "Approved", "Rejected", "Missing"].map(
                (st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                )
              )}
            </select>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Columns3 className="h-3.5 w-3.5" />
                <span>Columns</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {Object.keys(COLUMN_LABELS).map((colKey) => (
                <DropdownMenuItem
                  key={colKey}
                  onSelect={(e) => {
                    e.preventDefault();
                    setVisibleCols((prev) => ({
                      ...prev,
                      [colKey]: !prev[colKey],
                    }));
                  }}
                >
                  <input
                    type="checkbox"
                    readOnly
                    checked={visibleCols[colKey]}
                    className="h-3.5 w-3.5 accent-[var(--primary)]"
                  />
                  <span>{COLUMN_LABELS[colKey]}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </section>

        {/* Data Table (Desktop/Tablet) */}
        {!hydrated ? (
          <div className="h-64 animate-pulse rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)] md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      <th className="w-10 px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={toggleAllOnPage}
                          aria-label="Select all visible rows"
                          className="h-3.5 w-3.5 accent-[var(--primary)]"
                        />
                      </th>
                      <th className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleSort("employeeName")}
                          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                        >
                          Employee{" "}
                          <ArrowUpDown
                            className={`h-3 w-3 ${
                              sortBy === "employeeName" ? "text-[var(--primary-text)]" : ""
                            }`}
                          />
                        </button>
                      </th>
                      {visibleCols.employeeId && (
                        <th className="px-3 py-2.5">Emp ID</th>
                      )}
                      {visibleCols.client && (
                        <th className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSort("client")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            Client{" "}
                            <ArrowUpDown
                              className={`h-3 w-3 ${
                                sortBy === "client" ? "text-[var(--primary-text)]" : ""
                              }`}
                            />
                          </button>
                        </th>
                      )}
                      {visibleCols.project && (
                        <th className="px-3 py-2.5">Project</th>
                      )}
                      {visibleCols.workLocation && (
                        <th className="px-3 py-2.5">Location</th>
                      )}
                      {visibleCols.period && (
                        <th className="px-3 py-2.5">Period</th>
                      )}
                      {visibleCols.regularHours && (
                        <th className="px-3 py-2.5 text-right">Regular</th>
                      )}
                      {visibleCols.overtimeHours && (
                        <th className="px-3 py-2.5 text-right">OT</th>
                      )}
                      {visibleCols.totalHours && (
                        <th className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleSort("totalHours")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            Total{" "}
                            <ArrowUpDown
                              className={`h-3 w-3 ${
                                sortBy === "totalHours" ? "text-[var(--primary-text)]" : ""
                              }`}
                            />
                          </button>
                        </th>
                      )}
                      {visibleCols.submissionDate && (
                        <th className="px-3 py-2.5">Submitted</th>
                      )}
                      {visibleCols.status && (
                        <th className="px-3 py-2.5">Status</th>
                      )}
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {pageRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={visibleColCount}
                          className="px-4 py-12 text-center text-xs text-[var(--text-muted)]"
                        >
                          <p>No employee timesheets match the current filters.</p>
                          {hasActiveFilters && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-3"
                              onClick={resetFilters}
                            >
                              Reset filters
                            </Button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((row) => (
                        <tr
                          key={row.id}
                          className={`h-12 transition-colors ${
                            selectedIds.includes(row.id)
                              ? "bg-[var(--primary-soft)]/50"
                              : "hover:bg-[var(--bg-canvas)]/60"
                          }`}
                        >
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleRow(row.id)}
                              aria-label={`Select ${row.employeeName}`}
                              className="h-3.5 w-3.5 accent-[var(--primary)]"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => setDetailRecord(row)}
                              className="font-semibold text-[var(--text-primary)] hover:text-[var(--primary-text)] hover:underline"
                            >
                              {row.employeeName}
                            </button>
                          </td>
                          {visibleCols.employeeId && (
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                              {row.employeeId}
                            </td>
                          )}
                          {visibleCols.client && (
                            <td className="px-3 py-2.5 text-[var(--text-primary)]">
                              {row.client}
                            </td>
                          )}
                          {visibleCols.project && (
                            <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                              {row.project}
                            </td>
                          )}
                          {visibleCols.workLocation && (
                            <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                              {row.workLocation}
                            </td>
                          )}
                          {visibleCols.period && (
                            <td className="px-3 py-2.5 whitespace-nowrap text-[var(--text-secondary)]">
                              {row.period}
                            </td>
                          )}
                          {visibleCols.regularHours && (
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                              {formatHours(row.regularHours)}
                            </td>
                          )}
                          {visibleCols.overtimeHours && (
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--status-pending-text)]">
                              {row.overtimeHours > 0 ? formatHours(row.overtimeHours) : "—"}
                            </td>
                          )}
                          {visibleCols.totalHours && (
                            <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                              {formatHours(row.totalHours)}
                            </td>
                          )}
                          {visibleCols.submissionDate && (
                            <td className="px-3 py-2.5 text-[var(--text-muted)]">
                              {row.submissionDate}
                            </td>
                          )}
                          {visibleCols.status && (
                            <td className="px-3 py-2.5">
                              <TimesheetStatusBadge status={row.status} />
                            </td>
                          )}
                          <td className="px-4 py-2.5 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`Actions for ${row.employeeName}`}
                                  title="Actions"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onSelect={() => setDetailRecord(row)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>View Timesheet</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => handleRequestCorrection(row)}
                                >
                                  <span>Flag for Correction</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                <span>
                  Showing {pageRows.length} of {filtered.length} records
                  {selectedIds.length > 0 ? ` • ${selectedIds.length} selected` : ""}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="px-2 font-mono text-[11px]">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-2.5 md:hidden">
              {pageRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setDetailRecord(row)}
                  className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left shadow-[var(--shadow-xs)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {row.employeeName}
                    </span>
                    <TimesheetStatusBadge status={row.status} />
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-secondary)]">
                    <span className="font-mono">{row.employeeId}</span> • {row.client} —{" "}
                    {row.project}
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 font-mono text-xs tabular-nums">
                    <span className="text-[var(--text-muted)]">
                      {row.workLocation}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatHours(row.totalHours)} ({formatHours(row.overtimeHours)} OT)
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </main>

      <TimesheetDetailDrawer
        open={Boolean(detailRecord)}
        onOpenChange={(open) => !open && setDetailRecord(null)}
        record={detailRecord}
      />
    </div>
  );
}
