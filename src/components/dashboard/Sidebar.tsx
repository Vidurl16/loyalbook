"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { brand } from "@/lib/brand";

const I = "h-[18px] w-[18px] shrink-0";
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const navItems = [
  { href: "/dashboard", label: "Overview", icon: <svg className={I} viewBox="0 0 24 24" {...s}><path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" /><path d="M9 21V12h6v9" /></svg> },
  { href: "/dashboard/bookings", label: "Bookings", icon: <svg className={I} viewBox="0 0 24 24" {...s}><rect x="3" y="4" width="18" height="17" rx="1" /><path d="M3 9h18M8 2v4M16 2v4" /></svg> },
  { href: "/dashboard/clients", label: "Guests", icon: <svg className={I} viewBox="0 0 24 24" {...s}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.5a3.5 3.5 0 010 7M21.5 20c0-3-2-5.2-4.8-5.8" /></svg> },
  { href: "/dashboard/services", label: "Treatments", icon: <svg className={I} viewBox="0 0 24 24" {...s}><path d="M4 20c6-1 12-7 14-16-9 2-15 8-16 14" /><path d="M4 20l6-6" /></svg> },
  { href: "/dashboard/staff", label: "Therapists", icon: <svg className={I} viewBox="0 0 24 24" {...s}><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg> },
  { href: "/dashboard/gallery", label: "Gallery", icon: <svg className={I} viewBox="0 0 24 24" {...s}><rect x="3" y="4" width="18" height="16" rx="1" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-8 9" /></svg> },
  { href: "/dashboard/reviews", label: "Reviews", icon: <svg className={I} viewBox="0 0 24 24" {...s}><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.8l-5.5 2.9 1.2-6.1L3.2 9.4l6.1-.8z" /></svg> },
  { href: "/dashboard/loyalty", label: "Loyalty", icon: <svg className={I} viewBox="0 0 24 24" {...s}><path d="M12 2.5l1.8 5.2 5.4.2-4.3 3.3 1.5 5.3L12 13.4l-4.4 3.1 1.5-5.3-4.3-3.3 5.4-.2z" /><path d="M5 21h14" /></svg> },
  { href: "/dashboard/vouchers", label: "Vouchers", icon: <svg className={I} viewBox="0 0 24 24" {...s}><path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z" /><path d="M10 8v8" strokeDasharray="2 2" /></svg> },
  { href: "/dashboard/marketing", label: "Marketing", icon: <svg className={I} viewBox="0 0 24 24" {...s}><rect x="3" y="5" width="18" height="14" rx="1" /><path d="M3 7l9 6 9-6" /></svg> },
  { href: "/dashboard/mystery-shopper", label: "Secret Shopper", icon: <svg className={I} viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.5 2.5L16 9.5" /></svg> },
  { href: "/dashboard/analytics", label: "Analytics", icon: <svg className={I} viewBox="0 0 24 24" {...s}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg> },
  { href: "/dashboard/settings", label: "Settings", icon: <svg className={I} viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></svg> },
];

const plus = (
  <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const menu = (
  <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" {...s}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

function useActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === "/dashboard"
      ? pathname === href
      : href === "/dashboard/bookings"
        ? pathname.startsWith(href) && !pathname.startsWith("/dashboard/bookings/new")
        : pathname.startsWith(href);
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const isActive = useActive();
  return (
    <nav className="flex-1 space-y-0.5 p-3">
      {navItems.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-sm border-l-2 px-3 py-2.5 text-[13px] tracking-[0.02em] transition-colors ${
              active ? "border-[#fe329c] bg-white/5 text-white" : "border-transparent text-white/55 hover:bg-white/5 hover:text-white"
            }`}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/vivacious-mark.svg" alt="" className="h-5 w-auto" />
      <span className="font-display text-[19px] tracking-wide">{brand.name}</span>
    </Link>
  );
}

function AccountFooter() {
  const { data: session } = useSession();
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-[12px] text-white/40">
      <span className="truncate">{session?.user?.name ?? "Staff"}</span>
      <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} className="shrink-0 uppercase tracking-[0.1em] hover:text-white">
        Sign out
      </button>
    </div>
  );
}

/** Laptop and tablet: the dark sidebar. */
function DesktopSidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto bg-[#232122] text-white md:flex">
      <div className="border-b border-white/10 p-5">
        <Brand />
        <p className="mt-1.5 text-[10px] uppercase tracking-[0.22em] text-white/40">Admin panel</p>
      </div>
      <NavList />
      <div className="border-t border-white/10 p-4">
        <Link href="/dashboard/bookings/new" className="flex w-full items-center justify-center rounded-sm bg-[#d41d7f] py-2.5 text-[12px] uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90">
          + New booking
        </Link>
        <AccountFooter />
      </div>
    </aside>
  );
}

const TAB = "relative flex flex-1 flex-col items-center justify-center gap-1 pb-2 pt-2.5 text-[9px] uppercase tracking-[0.16em] transition-colors";

/** Phones: a slim top bar, a tab bar for the everyday pages, and the full menu in a sheet. */
function MobileNav() {
  const [open, setOpen] = useState(false);
  const isActive = useActive();
  const pathname = usePathname();
  const tabs = [navItems[0], navItems[1]];
  const after = [navItems[2]];
  const inMenu = !["/dashboard", "/dashboard/bookings", "/dashboard/clients"].some((h) => isActive(h)) && pathname !== "/dashboard/bookings/new";

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const tab = (item: (typeof navItems)[number], label: string) => {
    const active = isActive(item.href);
    return (
      <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`${TAB} ${active ? "text-[#232122]" : "text-[#8d8e8f]"}`}>
        <span className={`absolute top-0 h-0.5 w-8 bg-[#fe329c] transition-transform ${active ? "scale-x-100" : "scale-x-0"}`} />
        {item.icon}
        {label}
      </Link>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#232122] px-4 text-white md:hidden">
        <Brand />
        <span className="text-[10px] uppercase tracking-[0.22em] text-white/40">Admin</span>
      </header>

      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-[#efdcd8] bg-white/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {tab(tabs[0], "Today")}
        {tab(tabs[1], "Bookings")}
        <Link href="/dashboard/bookings/new" aria-label="New booking" className={`${TAB} text-[#d41d7f]`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fe329c] text-white shadow-[0_4px_12px_rgba(254,50,156,0.35)]">{plus}</span>
          New
        </Link>
        {after.map((i) => tab(i, i.label))}
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className={`${TAB} ${inMenu ? "text-[#232122]" : "text-[#8d8e8f]"}`}>
          <span className={`absolute top-0 h-0.5 w-8 bg-[#fe329c] transition-transform ${inMenu ? "scale-x-100" : "scale-x-0"}`} />
          {menu}
          Menu
        </button>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[82%] max-w-[320px] flex-col overflow-y-auto bg-[#232122] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-white/60 hover:text-white" aria-label="Close menu">
                <svg className="h-5 w-5" viewBox="0 0 24 24" {...s}>
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
            <div className="border-t border-white/10 p-4" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
              <Link href="/" className="block text-[12px] uppercase tracking-[0.1em] text-white/60 hover:text-white">
                View website →
              </Link>
              <AccountFooter />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** The admin frame around every /dashboard page (see `app/dashboard/layout.tsx`). */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#faf6f5] md:flex">
      <DesktopSidebar />
      <MobileNav />
      <div className="min-w-0 flex-1 pb-[84px] md:pb-0">{children}</div>
    </div>
  );
}
