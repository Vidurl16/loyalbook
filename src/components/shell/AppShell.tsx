"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./SiteHeader";
import { TabBar } from "./TabBar";

const AUTH_ROUTES = ["/login", "/signup"];

export function AppShell({ children, footer, hasTeam }: { children: React.ReactNode; footer: React.ReactNode; hasTeam: boolean }) {
  const pathname = usePathname();

  if (pathname.startsWith("/dashboard")) return <>{children}</>;

  const isAuth = AUTH_ROUTES.includes(pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader minimal={isAuth} hasTeam={hasTeam} />
      <div key={pathname} className={`page-in flex-1 ${isAuth ? "" : "pb-[76px] md:pb-0"}`}>
        {children}
      </div>
      {!isAuth && footer}
      {!isAuth && <TabBar />}
    </div>
  );
}
