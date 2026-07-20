"use client";

import {
  BarChart3,
  Boxes,
  Factory,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeft,
  PanelLeftClose,
  Package,
  Receipt,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { logout } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  ownerOnly?: boolean;
};

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    section: "Inventory",
    items: [
      { href: "/materials", label: "Raw materials", icon: Package },
      { href: "/products", label: "Products & recipes", icon: Boxes },
      { href: "/suppliers", label: "Suppliers", icon: Truck },
    ],
  },
  {
    section: "Operations",
    items: [
      { href: "/purchases", label: "Purchases", icon: ShoppingCart },
      { href: "/production", label: "Production", icon: Factory },
      { href: "/sales", label: "Sales", icon: Receipt },
      { href: "/expenses", label: "Expenses", icon: Wallet },
    ],
  },
  {
    section: "Settings",
    items: [{ href: "/team", label: "Team", icon: Users, ownerOnly: true }],
  },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const isOwner = user.role === "owner";

  // Restore the desktop collapsed preference after mount (avoids hydration mismatch).
  useEffect(() => {
    setCollapsed(localStorage.getItem("sidebar-collapsed") === "1");
  }, []);

  const toggleCollapsed = () =>
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("sidebar-collapsed", next ? "1" : "0");
      return next;
    });

  const nav = (
    <nav className="themed-scroll flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {NAV.map((group) => {
        const items = group.items.filter((i) => !i.ownerOnly || isOwner);
        if (items.length === 0) return null;
        return (
          <div key={group.section}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
              {group.section}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "focus-ring flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-accent-soft text-accent"
                          : "text-muted hover:bg-surface-2 hover:text-foreground",
                      )}
                    >
                      <item.icon className="size-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const brand = (trailing?: React.ReactNode) => (
    <div className="flex h-14 items-center gap-2.5 border-b border-border px-5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Boxes className="size-5" />
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold">Business Manager</p>
        <p className="truncate text-[11px] text-muted">Inventory &amp; profit</p>
      </div>
      {trailing}
    </div>
  );

  const footer = (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-3 rounded-md px-2 py-1.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
          {user.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-[11px] capitalize text-muted">
            {user.role}
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            title="Sign out"
            className="focus-ring flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface transition-transform duration-300 ease-in-out lg:flex",
          collapsed && "lg:-translate-x-full",
        )}
      >
        {brand(
          <button
            onClick={toggleCollapsed}
            className="focus-ring flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="size-4" />
          </button>,
        )}
        {nav}
        {footer}
      </aside>

      {/* Desktop reopen button (visible only when collapsed) */}
      <button
        onClick={toggleCollapsed}
        className={cn(
          "focus-ring fixed left-4 top-3 z-30 hidden size-9 items-center justify-center rounded-md border border-border bg-surface text-muted shadow-sm transition-opacity hover:bg-surface-2 hover:text-foreground lg:flex",
          collapsed
            ? "opacity-100"
            : "pointer-events-none opacity-0",
        )}
        aria-label="Open sidebar"
        title="Open sidebar"
      >
        <PanelLeft className="size-5" />
      </button>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur lg:hidden">
        <button
          onClick={() => setOpen(true)}
          className="focus-ring flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Boxes className="size-4" />
          </div>
          <span className="text-sm font-semibold">Business Manager</span>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border pr-2">
              {brand()}
              <button
                onClick={() => setOpen(false)}
                className="focus-ring flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2"
                aria-label="Close menu"
              >
                <X className="size-5" />
              </button>
            </div>
            {nav}
            {footer}
          </div>
        </div>
      )}

      {/* Main content */}
      <div
        className={cn(
          "transition-[padding] duration-300 ease-in-out",
          collapsed ? "lg:pl-0" : "lg:pl-60",
        )}
      >
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
