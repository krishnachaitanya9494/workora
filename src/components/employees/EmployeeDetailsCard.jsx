import { Badge } from "@/components/ui/Badge";

export default function EmployeeDetailsCard({ employee }) {
  const rows = [
    { label: "Department", value: employee?.department || "—" },
    { label: "Reporting To", value: employee?.reportingTo || "—" },
    { label: "Work Location", value: employee?.location || "—" },
    { label: "Joining Date", value: employee?.joiningDate || "—" },
    { label: "Employment Type", value: employee?.employmentType || "—" },
  ];

  return (
    <section
      aria-label="Employee Details"
      className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
    >
      <div className="divide-y divide-[var(--border-subtle)]">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 text-xs"
          >
            <span className="text-[var(--text-muted)]">{row.label}</span>
            <span className="font-medium text-[var(--text-primary)]">
              {row.value}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 pt-3 text-xs">
          <span className="text-[var(--text-muted)]">Status</span>
          <Badge variant={employee?.status === "Active" ? "approved" : "pending"}>
            {employee?.status || "—"}
          </Badge>
        </div>
      </div>
    </section>
  );
}
