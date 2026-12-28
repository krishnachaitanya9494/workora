"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Home,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Timer,
  Users,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/Sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";

const NAV_ITEMS = [
  { label: "My Access", href: "/my-access", Icon: LayoutGrid },
  { label: "Home", href: "/", Icon: Home },
  { label: "My Timesheet", href: "/time-sheets", Icon: Clock },
  { label: "Time Logs", href: "/time-logs", Icon: CalendarDays },
  { label: "Time Tracker", href: "/time-tracker", Icon: Timer },
  { label: "Team Timesheets", href: "/team-timesheets", Icon: Users },
  { label: "Approvals", href: "/approvals", Icon: ClipboardCheck },
  { label: "Exceptions", href: "/exceptions", Icon: AlertTriangle },
  { label: "Schedules", href: "/schedules", Icon: CalendarClock },
  { label: "Reports", href: "/reports", Icon: BarChart3 },
  { label: "Policies", href: "/policies", Icon: Settings },
  { label: "Admin Console", href: "/admin", Icon: ShieldCheck },
];

function NavList({ pathname, collapsed = false, onNavigate }) {
  return (
    <nav aria-label="Workspace Navigation">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ label, href, Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          const linkNode = (
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex items-center gap-2.5 rounded-[var(--radius-sm)] text-[13px] font-medium transition-colors ${
                collapsed ? "justify-center p-2" : "px-3 py-2"
              } ${
                isActive
                  ? "bg-[#2563eb]/25 text-[#f8fafc]"
                  : "text-[#94a3b8] hover:bg-white/[0.06] hover:text-[#f8fafc]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1.5 left-0 top-1.5 w-[3px] rounded-r-full bg-[#60a5fa]"
                />
              )}
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? "text-[#60a5fa]" : "text-[#64748b]"
                }`}
              />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );

          return (
            <li key={href}>
              {collapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                  <TooltipContent side="right">{label}</TooltipContent>
                </Tooltip>
              ) : (
                linkNode
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Sidebar({ mobileOpen = false, onOpenChange }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-white/10 bg-[var(--bg-shell-sidebar)] py-3 text-[#b3bac5] transition-[width] duration-150 md:flex ${
          collapsed
            ? "w-[var(--sidebar-collapsed,68px)] px-2"
            : "w-[var(--sidebar-expanded,248px)] px-2.5"
        }`}
        aria-label="Primary Sidebar"
      >
        <div className="flex-1 overflow-y-auto">
          <NavList pathname={pathname} collapsed={collapsed} />
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2.5">
          {!collapsed && (
            <span className="px-2 text-[11px] font-medium text-[#97a0af]">
              Enterprise Suite
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[#97a0af] transition-colors hover:bg-white/10 hover:text-white ${
              collapsed ? "mx-auto" : ""
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onOpenChange}>
        <SheetContent
          side="left"
          className="flex w-68 flex-col border-r border-white/10 bg-[var(--bg-shell-sidebar)] p-4 text-[#c1c7d0] md:hidden"
        >
          <SheetHeader className="mb-4 text-left">
            <SheetTitle className="text-sm font-semibold text-white">
              Workora Menu
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto">
            <NavList
              pathname={pathname}
              onNavigate={() => onOpenChange?.(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
