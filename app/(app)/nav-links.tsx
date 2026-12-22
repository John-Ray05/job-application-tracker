"use client";

import type { ReactNode } from "react";
import { PanelsTopLeft, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Applications", Icon: PanelsTopLeft, match: ["/dashboard", "/applications"] },
  { href: "/settings", label: "Settings", Icon: Settings, match: ["/settings"] },
];

export function NavLinks() {
  return <NavLinkList pathname={usePathname()} />;
}

/** Same links without an active state: the prerendered fallback until the URL is known. */
export function StaticNavLinks() {
  return <NavLinkList pathname="" />;
}

function NavLinkList({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {LINKS.map((link) => {
        const active = link.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            aria-label={link.label}
            className="workspace-link"
          >
            <link.Icon size={17} aria-hidden /><span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AccountDropdown({ children }: { children: ReactNode }) {
  return (
    <details className="account-menu relative"
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onClick={event => {
        if ((event.target as HTMLElement).closest("a")) event.currentTarget.open = false;
      }}
    >
      {children}
    </details>
  );
}
