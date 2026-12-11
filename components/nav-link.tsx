"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

// A link that reacts the moment it is clicked, so nobody wonders whether
// the click landed: it dims and shows three dots until the next page is up.
export function NavLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`nav-link ${className ?? ""}`}>
      <NavLinkLabel>{children}</NavLinkLabel>
    </Link>
  );
}

function NavLinkLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span className={pending ? "nav-link-pending" : undefined} aria-busy={pending}>
      {children}
      {pending ? <span aria-hidden="true">…</span> : null}
    </span>
  );
}
