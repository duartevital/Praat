"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Tutor", paths: ["/chat"] },
  { href: "/reading", label: "Read", paths: ["/reading"] },
  { href: "/listening", label: "Listen", paths: ["/listening"] },
  { href: "/vocabulary", label: "Words", paths: ["/vocabulary"] },
  { href: "/progress", label: "Progress", paths: ["/progress", "/conversations", "/mistakes", "/level"] },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-0.5 border-b border-line bg-ground px-3 max-md:overflow-x-auto md:h-screen md:w-48 md:flex-col md:items-stretch md:gap-1 md:border-r md:border-b-0 md:py-8"
    >
      <Link href="/" className="mr-auto px-2 text-lg font-semibold tracking-tight text-accent md:mr-0 md:mb-6">
        Praat
      </Link>
      {items.map((item) => {
        const active = pathname === item.href || item.paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-2 py-2 text-sm font-medium md:px-3 ${
              active ? "bg-accent-soft text-accent-strong" : "text-muted hover:bg-accent-soft hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
