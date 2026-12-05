"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { SettingsDialog } from "./SettingsDialog";
import { ThemeSwitcher } from "./ThemeSwitcher";

const NAV = [
  { href: "/", label: "Test" },
  { href: "/istatistik", label: "İstatistik" },
];

export function Header() {
  const pathname = usePathname();
  return (
    <header className="fade-when-typing mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5">
      <Link href="/" className="flex items-center gap-2 text-2xl font-bold tracking-tight text-fg">
        <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-md bg-main text-base text-bg">
          T
        </span>
        {APP_NAME}
      </Link>
      <nav aria-label="Ana menü" className="flex items-center gap-1 sm:gap-3">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname === item.href ? "page" : undefined}
            className={`rounded-md px-2 py-1 text-sm ${pathname === item.href ? "text-main" : "text-sub hover:text-fg"}`}
          >
            {item.label}
          </Link>
        ))}
        <ThemeSwitcher />
        <SettingsDialog />
      </nav>
    </header>
  );
}
