"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cn } from "@/components/ui";
import { resetDemoLedger } from "@/lib/demo/ledger";

const STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/signals", label: "Signals" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/campaigns", label: "Campaigns" },
  { href: "/roi", label: "Return" },
];

function normalise(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

function isActive(pathname: string, href: string): boolean {
  const current = normalise(pathname);
  if (href === "/") return current === "/";
  return current === href || current.startsWith(`${href}/`);
}

function resetDemo() {
  const confirmed = window.confirm(
    "Reset the demo? Campaigns, launches, and simulated bookings saved in this browser will be cleared.",
  );
  if (!confirmed) return;
  resetDemoLedger();
  window.location.reload();
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#F4EBDD" />
      <path d="M9 7v16M16 11v12M23 6v17" stroke="#12241C" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 25h18" stroke="#9A4516" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function NavLinks({ pathname, onDark }: { pathname: string; onDark: boolean }) {
  return (
    <nav className={cn("flex gap-1", onDark ? "flex-col" : "flex-wrap")}>
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full text-sm whitespace-nowrap",
              onDark ? "px-3 py-2" : "px-2.5 py-1.5",
              onDark
                ? active
                  ? "bg-white/10 text-[var(--paper)]"
                  : "text-[#d5e4db] hover:bg-white/5"
                : active
                  ? "bg-[var(--deep)] text-[var(--paper)]"
                  : "text-[var(--ink)] hover:bg-[var(--paper-2)]",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-[var(--paper)] focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="lg:grid lg:grid-cols-[248px_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col bg-[var(--deep)] px-5 py-6 text-[var(--paper)] lg:flex">
          <Link href="/" className="flex items-center gap-3">
            <Mark />
            <span>
              <span className="font-serif block text-xl leading-none">DemandOS</span>
              <span className="mt-1 block text-xs leading-snug text-[#c9ddd2]">
                The AI growth engine for destinations
              </span>
            </span>
          </Link>
          <div className="mt-10">
            <NavLinks pathname={pathname} onDark />
          </div>
          <div className="mt-auto border-t border-white/10 pt-4 text-sm text-[#c9ddd2]">
            <p className="text-[var(--paper)]">Livingstone, Zambia</p>
            <p className="mt-1">Victoria Falls · simulated demo data</p>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur lg:hidden">
            <div className="flex items-center gap-3 px-4 py-3">
              <Mark />
              <div>
                <p className="font-serif text-lg leading-none">DemandOS</p>
                <p className="text-xs text-[var(--muted)]">Livingstone · simulated</p>
              </div>
            </div>
            <div className="px-3 pb-3">
              <NavLinks pathname={pathname} onDark={false} />
            </div>
          </header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--line)] bg-[var(--copper-soft)] px-4 py-2 text-sm text-[var(--ink)] sm:px-8 lg:px-10">
            <p>Simulated demo data · Victoria Falls, Zambia · Ad platforms and bookings here are not live.</p>
            {STATIC_DEMO ? (
              <button
                type="button"
                onClick={resetDemo}
                className="font-medium text-[var(--copper)] underline decoration-[var(--copper)] underline-offset-2"
              >
                Reset demo
              </button>
            ) : null}
          </div>
          <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
