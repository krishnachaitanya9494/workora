"use client";

import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Shared clean shell for Timesheets & Management module pages.
 * Each route passes its title, subtitle, and optional summary stats.
 */
export default function TimesheetModuleView({
  title,
  subtitle,
  stats = [],
  children,
}) {
  return (
    <div className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div aria-hidden="true" className="h-[3px] w-full bg-[var(--primary)]" />

        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-1.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]"
            >
              <Link
                href="/my-access"
                className="text-[var(--text-secondary)] hover:text-[var(--primary-text)]"
              >
                My Access
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[var(--text-primary)]">
                {title}
              </span>
            </nav>

            <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {subtitle}
              </p>
            )}
          </div>

          <Button variant="outline" size="sm" asChild>
            <Link href="/my-access">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to My Access</span>
            </Link>
          </Button>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-5 p-6">
        {stats.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 shadow-[var(--shadow-xs)]"
              >
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {stat.label}
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)]">
          {children || (
            <p className="text-sm text-[var(--text-secondary)]">
              {title} workspace is ready. Start adding your timesheet features
              here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
