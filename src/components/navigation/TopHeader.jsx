"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  Clock,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import Logo from "../common/logo";

const THEME_STORAGE_KEY = "workora_theme_v1";

const INITIAL_NOTIFICATIONS = [
  {
    id: "n1",
    title: "Sample report loaded",
    desc: "Synthetic punch records are ready for the local demo.",
    time: "Just now",
    unread: true,
    href: "/time-sheets",
  },
  {
    id: "n2",
    title: "Team timesheets ready",
    desc: "Weekly summary generated for Nov 23 – Nov 29, 2026.",
    time: "1h ago",
    unread: true,
    href: "/team-timesheets",
  },
  {
    id: "n3",
    title: "Attendance report synced",
    desc: "Sample attendance records are ready to review.",
    time: "Today",
    unread: false,
    href: "/schedules",
  },
];

export default function TopHeader({
  orgName = "Costaff Global Pvt Ltd",
  onOpenCommandPalette,
  onMenuClick,
  mobileMenuOpen = false,
  userInitials = "SE",
}) {
  const router = useRouter();
  const [isDark, setIsDark] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const shouldBeDark = saved === "dark";
      setIsDark(shouldBeDark);
      document.documentElement.classList.toggle("dark", shouldBeDark);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleOpenNotification = (notif) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
    );
    if (notif.href) router.push(notif.href);
  };

  const handleResetDemoData = () => {
    try {
      Object.keys(window.localStorage)
        .filter((k) => k.startsWith("workora_") && k !== THEME_STORAGE_KEY)
        .forEach((k) => window.localStorage.removeItem(k));
      window.location.reload();
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <>
      <header className="z-20 flex h-[var(--header-height,56px)] shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[var(--bg-shell-header)] px-5 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-white/90 hover:bg-white/10 md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Link
            href="/my-access"
            aria-label="Open My Access App Launcher"
            title="App Launcher"
            className="hidden h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-white/80 hover:bg-white/10 hover:text-white md:inline-flex"
          >
            <LayoutGrid className="h-4 w-4" />
          </Link>

          <Logo />
          <span className="hidden h-4 w-px bg-white/15 sm:inline-flex" />

          <button
            type="button"
            onClick={() => router.push("/my-access")}
            className="hidden cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-white/95 hover:bg-white/15 sm:inline-flex"
          >
            <span>{orgName}</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open quick command palette"
          className="hidden max-w-md flex-1 cursor-pointer items-center justify-between rounded-[var(--radius-sm)] border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/80 hover:bg-white/15 md:flex"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Jump to module, employee, or action...</span>
          </span>
          <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white/90">
            Ctrl K
          </kbd>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Quick search"
            title="Quick search"
            className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-white/85 hover:bg-white/10 hover:text-white md:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-white/85 hover:bg-white/10 hover:text-white"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notifications Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Notifications"
                title="Notifications"
                className="relative cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-white/85 hover:bg-white/10 hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--bg-shell-header)]" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2.5">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--primary-text)] hover:underline"
                  >
                    <CheckCheck className="h-3 w-3" /> Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {notifications.map((n) => (
                  <DropdownMenuItem
                    key={n.id}
                    onSelect={() => handleOpenNotification(n)}
                    className={`flex flex-col items-start gap-0.5 rounded-none px-3 py-2.5 ${
                      n.unread ? "bg-[var(--primary-soft)]/50" : ""
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {n.title}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {n.time}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {n.desc}
                    </span>
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Help Dialog Trigger */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help and keyboard shortcuts"
            title="Help & Shortcuts"
            className="hidden cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-white/85 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* Settings Link */}
          <Link
            href="/policies"
            aria-label="Settings and Policies"
            title="Settings & Policies"
            className="hidden rounded-[var(--radius-sm)] p-1.5 text-white/85 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            <Settings className="h-4 w-4" />
          </Link>

          {/* Profile Menu Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="User profile menu"
                title="Sample Employee 01 (DEMO-001)"
                className="ml-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-blue-400/40 bg-[#2563eb] text-[11px] font-bold text-white hover:opacity-90"
              >
                {userInitials}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Sample Employee 01
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  DEMO-001 • Sample Department
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => router.push("/time-sheets")}>
                <Clock className="h-3.5 w-3.5" />
                <span>My Timesheet</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/time-tracker")}>
                <Timer className="h-3.5 w-3.5" />
                <span>Time Tracker</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/schedules")}>
                <CalendarClock className="h-3.5 w-3.5" />
                <span>Attendance &amp; Shifts</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/reports")}>
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Reports</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => router.push("/employee")}>
                <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold">Switch to Employee Portal</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/admin")}>
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--primary-text)]" />
                <span className="font-semibold">Switch to Admin Console</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={toggleTheme}>
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleResetDemoData}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo Data</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Help & Keyboard Shortcuts Dialog */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-[var(--primary-text)]" />
              Help &amp; Keyboard Shortcuts
            </DialogTitle>
            <DialogDescription>
              Quick shortcuts for navigating Workora faster.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 text-xs">
            {[
              { keys: "Ctrl + K", desc: "Open quick module switcher" },
              { keys: "N", desc: "Focus timer / add new entry" },
              { keys: "T", desc: "Jump calendar back to Today" },
              { keys: "Alt + ← / →", desc: "Previous / Next week or month" },
              { keys: "Esc", desc: "Cancel drag selection or close drawer" },
            ].map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
              >
                <span className="text-[var(--text-secondary)]">{item.desc}</span>
                <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--text-primary)]">
                  {item.keys}
                </kbd>
              </div>
            ))}
          </div>

          <div className="mt-3 flex justify-end">
            <Button size="sm" onClick={() => setHelpOpen(false)}>
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
