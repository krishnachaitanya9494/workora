"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
  SearchX,
} from "lucide-react";
import { APP_CATEGORIES, MY_ACCESS_APPS } from "@/lib/myAccessApps";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import AppCard from "./my-access/AppCard";
import AppSearchBar from "./my-access/AppSearchBar";

const PAGE_SIZE = 9;

export default function MyAccessView() {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [comingSoonApp, setComingSoonApp] = useState(null);

  const handleOpenApp = (app) => {
    if (app.isAvailable && app.href) {
      router.push(app.href);
    } else {
      setComingSoonApp(app);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filteredApps = MY_ACCESS_APPS.filter((app) => {
    const matchesSearch =
      !normalizedQuery || app.name.toLowerCase().includes(normalizedQuery);
    const matchesCategory =
      selectedCategory === "All" || app.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedApps = filteredApps.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const activeCount = MY_ACCESS_APPS.filter((app) => app.isAvailable).length;

  return (
    <div className="flex min-h-full flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div aria-hidden="true" className="h-[3px] w-full bg-[var(--primary)]" />

        <div className="mx-auto max-w-6xl px-6 pb-4.5 pt-5.5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Layers className="h-3.5 w-3.5 text-[var(--primary-text)]" />
                <span>Workora Enterprise Launcher</span>
              </div>

              <div className="mt-1.5 flex items-center gap-3">
                <span className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary)] text-white">
                  <LayoutGrid className="h-5 w-5" />
                </span>
                <div>
                  <h1 className="text-[22px] font-bold leading-tight tracking-tight text-[var(--text-primary)]">
                    My Access
                  </h1>
                  <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                    Launch personal timesheets, team approvals, schedules, and
                    time reports from one unified workspace.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <strong className="mr-1 text-[var(--text-primary)]">
                  {MY_ACCESS_APPS.length}
                </strong>
                Total Apps
              </div>
              <div className="rounded-[4px] border border-[var(--status-submitted-border)] bg-[var(--status-submitted-bg)] px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-wide text-[var(--status-submitted-text)]">
                <strong className="mr-1">{activeCount}</strong>
                Ready
              </div>
            </div>
          </div>

          <div className="mt-4.5">
            <AppSearchBar
              query={query}
              onQueryChange={(val) => {
                setQuery(val);
                setPage(1);
              }}
              categories={APP_CATEGORIES}
              selectedCategory={selectedCategory}
              onCategoryChange={(cat) => {
                setSelectedCategory(cat);
                setPage(1);
              }}
              totalVisible={filteredApps.length}
            />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-6 pb-10 pt-6">
        {filteredApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-14 text-center">
            <SearchX className="h-8 w-8 text-[var(--text-muted)]" />
            <h2 className="mt-3 text-[15px] font-bold text-[var(--text-primary)]">
              No matching applications
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              No applications matched &ldquo;{query}&rdquo;. Try another keyword
              or clear your filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setQuery("");
                setSelectedCategory("All");
                setPage(1);
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {paginatedApps.map((app) => (
                <AppCard key={app.id} app={app} onOpenApp={handleOpenApp} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                <span>
                  Page <strong>{currentPage}</strong> of{" "}
                  <strong>{totalPages}</strong> • {filteredApps.length} apps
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
                    <span>Prev</span>
                  </Button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                    (num) => (
                      <Button
                        key={num}
                        size="sm"
                        variant={num === currentPage ? "primary" : "outline"}
                        onClick={() => setPage(num)}
                        className="min-w-8 px-2"
                      >
                        {num}
                      </Button>
                    )
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog
        open={Boolean(comingSoonApp)}
        onOpenChange={(open) => {
          if (!open) setComingSoonApp(null);
        }}
      >
        <DialogContent>
          {comingSoonApp && (
            <>
              <DialogHeader>
                <DialogTitle>{comingSoonApp.name}</DialogTitle>
                <DialogDescription>
                  Scheduled enterprise module for {comingSoonApp.name}.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button onClick={() => setComingSoonApp(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
