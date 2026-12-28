"use client";

import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";

const SUB_TABS = ["All Employees", "Directory", "Org Chart", "Onboarding", "Exit"];

export default function EmployeesHeader({
  activeTab = "All Employees",
  onTabChange,
  onAddEmployee,
}) {
  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pt-5 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Employees
        </h1>
        <Button onClick={onAddEmployee}>+ Add Employee</Button>
      </div>

      <div className="mt-4">
        <Tabs tabs={SUB_TABS} activeTab={activeTab} onChange={onTabChange} />
      </div>
    </div>
  );
}
