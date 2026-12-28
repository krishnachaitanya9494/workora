"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { MY_ACCESS_APPS } from "@/lib/myAccessApps";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";

export default function CommandPalette({ open, onOpenChange }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const normalized = query.trim().toLowerCase();
  const matches = MY_ACCESS_APPS.filter(
    (app) =>
      !normalized ||
      app.name.toLowerCase().includes(normalized) ||
      app.category.toLowerCase().includes(normalized)
  );

  const handleSelect = (href) => {
    setQuery("");
    onOpenChange(false);
    if (href) router.push(href);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery("");
        onOpenChange(next);
      }}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
          <DialogDescription>
            Search and jump to any Workora module.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center border-b border-[var(--border-subtle)] px-3.5 py-2.5">
          <Search className="mr-2.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module (e.g. My Timesheet, Approvals, Reports)..."
            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {matches.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No matching modules found.
            </div>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {matches.map((app) => (
                <li key={app.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(app.href)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-[var(--bg-surface-subtle)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={app.image}
                        alt={app.name}
                        className="h-5 w-5 rounded object-contain"
                      />
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {app.name}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {app.category}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
