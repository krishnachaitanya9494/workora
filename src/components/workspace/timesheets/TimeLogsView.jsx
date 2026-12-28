"use client";

import { useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { STAFFING_KEYS } from "@/lib/staffingTimeData";
import { useLocalStorage } from "@/lib/storage";
import TimesheetModuleView from "./TimesheetModuleView";

const PAGE_SIZE = 6;

/**
 * Time Logs module (Section 6):
 * Filterable, searchable, sortable, paginated log of all time entries.
 */
export default function TimeLogsView() {
  const [entries] = useLocalStorage(STAFFING_KEYS.ENTRIES, []);

  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [clientFilter, setClientFilter] = useState("All");
  const [projectFilter, setProjectFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const safeEntries = Array.isArray(entries) ? entries : [];
  const clientOptions = [...new Set(safeEntries.map((e) => e.client).filter(Boolean))];
  const employeeOptions = [...new Set(safeEntries.map((e) => e.employeeName).filter(Boolean))];
  const projectOptions = [...new Set(safeEntries.map((e) => e.project).filter(Boolean))];

  const filtered = safeEntries
    .filter((item) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !item.task?.toLowerCase().includes(q) &&
        !item.client?.toLowerCase().includes(q) &&
        !item.project?.toLowerCase().includes(q) &&
        !item.employeeName?.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (dateFrom && item.date < dateFrom) return false;
      if (dateTo && item.date > dateTo) return false;
      if (employeeFilter !== "All" && item.employeeName !== employeeFilter) return false;
      if (clientFilter !== "All" && item.client !== clientFilter) return false;
      if (projectFilter !== "All" && item.project !== projectFilter) return false;
      if (statusFilter !== "All" && item.status !== statusFilter) return false;
      return true;
    })
    .sort((a, b) =>
      sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)
    );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const totalHours = Number(
    filtered.reduce((s, e) => s + (Number(e.totalHours) || 0), 0).toFixed(2)
  );

  return (
    <TimesheetModuleView
      title="Time Logs"
      subtitle="Audit-ready log of employee working hours across clients and projects."
      stats={[
        { label: "Filtered Entries", value: String(filtered.length) },
        { label: "Total Duration", value: `${totalHours} hrs` },
        { label: "Entry Sources", value: "Grid & Timer" },
      ]}
    >
      <div className="space-y-4">
        {/* Filters Bar */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search employee, client, activity..."
              className="h-9 pl-8 text-xs"
            />
          </div>

          <Input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="h-9 text-xs"
          />
          <Input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="h-9 text-xs"
          />

          <select
            value={clientFilter}
            onChange={(e) => {
              setClientFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
          >
            <option value="All">All Clients</option>
            {clientOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
          >
            <option value="All">All Employees</option>
            {employeeOptions.map((emp) => (
              <option key={emp} value={emp}>
                {emp}
              </option>
            ))}
          </select>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
          >
            <option value="All">All Projects</option>
            {projectOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortAsc((prev) => !prev)}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Date: {sortAsc ? "Oldest" : "Newest"}</span>
          </Button>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)]">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
              <tr>
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Employee</th>
                <th className="p-2.5">Client</th>
                <th className="p-2.5">Project</th>
                <th className="p-2.5">Activity</th>
                <th className="p-2.5">Start</th>
                <th className="p-2.5">End</th>
                <th className="p-2.5">Duration</th>
                <th className="p-2.5">Source</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="p-6 text-center text-[var(--text-secondary)]"
                  >
                    No matching time logs found.
                  </td>
                </tr>
              ) : (
                paginated.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-[var(--border-subtle)]"
                  >
                    <td className="p-2.5 font-medium whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="p-2.5">{row.employeeName}</td>
                    <td className="p-2.5">{row.client}</td>
                    <td className="p-2.5">{row.project}</td>
                    <td className="p-2.5">{row.task}</td>
                    <td className="p-2.5">{row.clockIn}</td>
                    <td className="p-2.5">{row.clockOut}</td>
                    <td className="p-2.5 font-semibold">{row.totalHours}h</td>
                    <td className="p-2.5">{row.source}</td>
                    <td className="p-2.5">
                      <Badge variant={row.status === "Approved" ? "approved" : "default"}>
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>
            Page {currentPage} of {totalPages} ({filtered.length} records)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </TimesheetModuleView>
  );
}
