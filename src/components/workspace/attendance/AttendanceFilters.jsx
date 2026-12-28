"use client";

import { Download, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ATTENDANCE_STATUSES } from "@/lib/attendanceDomain";

export default function AttendanceFilters({
  search,
  onSearchChange,
  client,
  onClientChange,
  clients = [],
  project,
  onProjectChange,
  projects = [],
  location,
  onLocationChange,
  locations = [],
  department,
  onDepartmentChange,
  departments = [],
  status,
  onStatusChange,
  viewMode,
  groupBy,
  onGroupByChange,
  onReset,
  onExport,
}) {
  const hasFilters =
    Boolean(search.trim()) ||
    client !== "All" ||
    project !== "All" ||
    location !== "All" ||
    department !== "All" ||
    status !== "All";

  const selectClass =
    "h-9 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20";

  return (
    <section
      aria-label="Attendance filters"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-xs)]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search employee or ID..."
            aria-label="Search employee"
            className="h-9 w-52 pl-8 text-xs"
          />
        </div>

        <select
          value={client}
          aria-label="Filter by client"
          onChange={(e) => {
            onClientChange(e.target.value);
            onProjectChange("All");
          }}
          className={selectClass}
        >
          <option value="All">All Clients</option>
          {clients.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={project}
          aria-label="Filter by project"
          onChange={(e) => onProjectChange(e.target.value)}
          className={selectClass}
        >
          <option value="All">All Projects</option>
          {projects.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={location}
          aria-label="Filter by location"
          onChange={(e) => onLocationChange(e.target.value)}
          className={selectClass}
        >
          <option value="All">All Locations</option>
          {locations.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          value={department}
          aria-label="Filter by department"
          onChange={(e) => onDepartmentChange(e.target.value)}
          className={selectClass}
        >
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={status}
          aria-label="Filter by attendance status"
          onChange={(e) => onStatusChange(e.target.value)}
          className={selectClass}
        >
          <option value="All">All Statuses</option>
          {ATTENDANCE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {viewMode === "grid" && (
          <select
            value={groupBy}
            aria-label="Group employee rows"
            onChange={(e) => onGroupByChange(e.target.value)}
            className={selectClass}
          >
            <option value="client">Group: Client</option>
            <option value="project">Group: Project</option>
            <option value="none">Group: None</option>
          </select>
        )}

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        )}
      </div>

      <Button variant="outline" size="sm" onClick={onExport}>
        <Download className="h-3.5 w-3.5" />
        <span>Export CSV</span>
      </Button>
    </section>
  );
}
