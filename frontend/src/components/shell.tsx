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

function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav className="flex flex-wrap gap-x-1 gap-y-1">
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "px-2.5 py-1.5 text-sm whitespace-nowrap",
              active
                ? "text-[var(--ink)] underline decoration-[var(--ink)] underline-offset-8"
                : "text-[var(--faint)] hover:text-[var(--ink)]",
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
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:bg-[var(--ink)] focus:px-3 focus:py-2 focus:text-[var(--bg)]"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-4">
          <Link href="/" className="block">
            <span className="font-serif block text-[1.85rem] leading-none">DemandOS</span>
            <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--faint)]">
              Livingstone, Zambia
            </span>
          </Link>
          <NavLinks pathname={pathname} />
        </div>
      </header>
      <div className="border-b border-[var(--line)]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm text-[var(--muted)] sm:px-8">
          <p>Simulated demo data · Victoria Falls, Zambia · Ad platforms and bookings here are not live.</p>
          {STATIC_DEMO ? (
            <button
              type="button"
              onClick={resetDemo}
              className="font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4"
            >
              Reset demo
            </button>
          ) : null}
        </div>
      </div>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8 lg:py-14">
        {children}
      </main>
    </div>
  );
}
