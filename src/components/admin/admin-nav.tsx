"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Tags,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

const items = [
  {
    href: "/admin/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  { href: "/admin/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/dashboard/categories", label: "Categories", icon: Tags },
  { href: "/admin/dashboard/media", label: "Media", icon: ImageIcon },
  { href: "/admin/dashboard/enquiries", label: "Enquiries", icon: Inbox },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm transition-colors focus-visible:outline-2",
              active ? "bg-cyan/10 text-cyan" : "text-ink-soft hover:text-ink",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
