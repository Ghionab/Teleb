"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Users,
  Trophy,
  Menu,
  X,
  History,
  Calendar,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  {
    label: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    description: "Overview & stats",
  },
  {
    label: "SIM Numbers",
    href: "/numbers",
    icon: Smartphone,
    description: "Manage all SIMs",
  },
  {
    label: "Ready to Play",
    href: "/ready",
    icon: CheckCircle2,
    description: "Cooldown expired",
  },
  {
    label: "Win History",
    href: "/history",
    icon: History,
    description: "All wins",
  },
  {
    label: "Yesterday",
    href: "/yesterday",
    icon: Calendar,
    description: "Yesterday's wins",
  },
  {
    label: "Unpaid Wins",
    href: "/unpaid",
    icon: AlertCircle,
    description: "Pending payments",
  },
  {
    label: "Owners",
    href: "/owners",
    icon: Users,
    description: "Owner management",
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 shadow-lg shadow-violet-500/30">
          <Trophy className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-foreground leading-none">
            Trivia Ops
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">Manager</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                isActive
                  ? "bg-primary/15 text-primary border border-primary/20 shadow-sm"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive ? "text-primary" : "group-hover:text-foreground"
                )}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium leading-none">{item.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {item.description}
                </p>
              </div>
              {isActive && (
                <div className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-slow" />
            <span className="text-xs text-muted-foreground">System Online</span>
          </div>
          <p className="text-xs text-muted-foreground/60 mt-1">
            Trivia Operation Manager v1.0
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden flex items-center justify-center h-9 w-9 rounded-xl bg-card border border-border shadow-lg"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle navigation"
      >
        {mobileOpen ? (
          <X className="h-4 w-4" />
        ) : (
          <Menu className="h-4 w-4" />
        )}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <div
        className={cn(
          "fixed left-0 top-0 z-40 h-full w-64 bg-card border-r border-border shadow-xl transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <SidebarContent />
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-full w-64 shrink-0 flex-col border-r border-border bg-card">
        <SidebarContent />
      </div>
    </>
  );
}
