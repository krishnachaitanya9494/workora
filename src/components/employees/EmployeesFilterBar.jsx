"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/Input";

export default function EmployeesFilterBar({
  search = "",
  onSearchChange,
  department = "",
  onDepartmentChange,
  departments = [],
  location = "",
  onLocationChange,
  locations = [],
  status = "",
  onStatusChange,
  statuses = ["Active", "On Leave", "Inactive"],
}) {
  const selectClass =
    "h-9 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20";

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative w-full sm:w-64">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <Input
          type="text"
          value={search}
          onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          placeholder="Search employee"
          className="pl-9"
        />
      </div>

      <select
        value={department}
        onChange={(e) => onDepartmentChange && onDepartmentChange(e.target.value)}
        className={selectClass}
      >
        <option value="">Department</option>
        {departments.map((dept) => (
          <option key={dept} value={dept}>
            {dept}
          </option>
        ))}
      </select>

      <select
        value={location}
        onChange={(e) => onLocationChange && onLocationChange(e.target.value)}
        className={selectClass}
      >
        <option value="">Location</option>
        {locations.map((loc) => (
          <option key={loc} value={loc}>
            {loc}
          </option>
        ))}
      </select>

      <select
        value={status}
        onChange={(e) => onStatusChange && onStatusChange(e.target.value)}
        className={selectClass}
      >
        <option value="">Status</option>
        {statuses.map((st) => (
          <option key={st} value={st}>
            {st}
          </option>
        ))}
      </select>
    </div>
  );
}
