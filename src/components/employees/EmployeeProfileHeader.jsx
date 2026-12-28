"use client";

import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";

const PROFILE_TABS = [
  "Overview",
  "Personal",
  "Job",
  "Time & Attendance",
  "Leave",
  "Documents",
];

export default function EmployeeProfileHeader({
  employee,
  activeTab = "Overview",
  onTabChange,
  onBack,
  onEdit,
}) {
  const initials =
    employee?.initials || employee?.name?.slice(0, 2).toUpperCase() || "—";

  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pt-5 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="outline"
              size="icon"
              onClick={onBack}
              aria-label="Back to employees"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white">
            {initials}
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {employee?.name || "Employee Profile"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {employee?.id || "—"} • {employee?.designation || "—"}
            </p>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={onEdit}>
          Edit
        </Button>
      </div>

      <div className="mt-4">
        <Tabs tabs={PROFILE_TABS} activeTab={activeTab} onChange={onTabChange} />
      </div>
    </div>
  );
}
