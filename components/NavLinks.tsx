"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { label: "DASHBOARD", href: "/" },
  { label: "TASKS",     href: "/tasks" },
  { label: "WORKFLOWS", href: "/workflows" },
  { label: "SETTINGS",  href: "/settings" },
];

export default function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {NAV_LINKS.map(({ label, href }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} style={{
            fontFamily: "var(--font-share-tech)", fontSize: "13px",
            letterSpacing: "2px",
            color: active ? "var(--cyan)" : "var(--muted)",
            transition: "color 0.15s",
          }}>{label}</Link>
        );
      })}
    </>
  );
}
