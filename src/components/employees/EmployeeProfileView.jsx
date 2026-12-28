"use client";

import { useState } from "react";
import EmployeeProfileHeader from "./EmployeeProfileHeader";
import EmployeeDetailsCard from "./EmployeeDetailsCard";
import EmployeeSummaryCard from "./EmployeeSummaryCard";
import LeaveBalanceCard from "./LeaveBalanceCard";

export default function EmployeeProfileView({ employee, onBack }) {
  const [profileTab, setProfileTab] = useState("Overview");

  return (
    <div>
      <EmployeeProfileHeader
        employee={employee}
        activeTab={profileTab}
        onTabChange={setProfileTab}
        onBack={onBack}
      />

      <div className="p-4 md:p-6">
        {profileTab === "Overview" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <EmployeeDetailsCard employee={employee} />
            <div className="flex flex-col gap-4">
              <EmployeeSummaryCard
                tenure={employee?.tenure ?? "—"}
                onLeave={employee?.onLeave ?? "—"}
                attendance={employee?.attendance ?? "—"}
              />
              <LeaveBalanceCard
                casual={employee?.leaveBalance?.casual ?? "—"}
                sick={employee?.leaveBalance?.sick ?? "—"}
                earned={employee?.leaveBalance?.earned ?? "—"}
              />
            </div>
          </div>
        ) : (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
            {profileTab} details for{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {employee?.name || "this employee"}
            </span>{" "}
            will appear here once connected to your data source.
          </div>
        )}
      </div>
    </div>
  );
}
