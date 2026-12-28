"use client";

import { useEffect, useState } from "react";
import TopHeader from "./TopHeader";
import Sidebar from "./Sidebar";
import CommandPalette from "./CommandPalette";

export default function WorkspaceShell({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader
        onOpenCommandPalette={() => setCommandOpen(true)}
        mobileMenuOpen={mobileMenuOpen}
        onMenuClick={() => setMobileMenuOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
        />
        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>

      <footer className="hidden h-7 shrink-0 items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[11px] text-[var(--text-muted)] sm:flex">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--secondary)]" />
          <span className="font-medium text-[var(--text-secondary)]">
            Workora Enterprise Suite
          </span>
          <span>•</span>
          <span>Workspace Ready</span>
        </div>
        <span>Press Ctrl+K to switch modules</span>
      </footer>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}
