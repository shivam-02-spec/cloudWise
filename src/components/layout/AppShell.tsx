"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Cloud,
  Database,
  GitCompareArrows,
  IndianRupee,
  LayoutDashboard,
  Lightbulb,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { HACKATHON_META } from "@/config/cloudConfig";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Workload Input", href: "/workload", icon: SlidersHorizontal },
  { label: "Recommendations", href: "/recommendations", icon: Lightbulb },
  { label: "Cost Analysis", href: "/cost-analysis", icon: IndianRupee },
  { label: "Elasticity Sim", href: "/elasticity", icon: Activity },
  { label: "Saved Scenarios", href: "/scenarios", icon: Database },
  { label: "Compare Scenarios", href: "/compare", icon: GitCompareArrows },
  { label: "How We Decide", href: "/how-we-decide", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 z-30">
        <Link
          href="/"
          className="flex items-center gap-3 px-5 py-5 border-b border-slate-800 hover:bg-slate-800/40 transition-colors"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-white">
              {HACKATHON_META.appName}
            </div>
            <div className="text-[11px] text-blue-300 truncate">
              Service &amp; Cost Advisor
            </div>
          </div>
        </Link>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg bg-slate-800/70 p-3 text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-white">{HACKATHON_META.college}</p>
            <p>{HACKATHON_META.course}</p>
            <p className="text-blue-300">
              {HACKATHON_META.event} · PS #{HACKATHON_META.problemNumber}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-slate-900 text-slate-100 flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Cloud className="h-4 w-4" />
                </div>
                <span className="font-bold text-white">{HACKATHON_META.appName}</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Mobile/Context Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <Cloud className="h-5 w-5 text-blue-600" />
              <span className="font-bold text-slate-900">{HACKATHON_META.appName}</span>
            </div>
            <span className="hidden lg:inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              ABES Cloud Rate Card Active · Target Utilisation 70% · 720 hrs/month
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/how-we-decide"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Methodology
            </Link>
            <Link
              href="/workload"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors shadow-xs"
            >
              New Analysis
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 lg:px-8 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span>
              {HACKATHON_META.appName} · {HACKATHON_META.college} · {HACKATHON_META.course}
            </span>
            <div className="flex items-center gap-4">
              <Link href="/health" className="hover:text-blue-700 underline-offset-2 hover:underline">
                /health
              </Link>
              <Link href="/api/health" className="hover:text-blue-700 underline-offset-2 hover:underline">
                API Status
              </Link>
              <Link href="/how-we-decide" className="hover:text-blue-700 underline-offset-2 hover:underline">
                Formulas
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
