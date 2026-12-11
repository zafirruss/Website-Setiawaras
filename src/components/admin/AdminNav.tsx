"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

export type NavItem = { href: string; label: string; icon: string; badge?: number; section?: string };

export default function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu pengelola">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <div key={item.href} className="admin-nav-entry">
            {item.section && <span className="admin-nav-section">{item.section}</span>}
            <Link href={item.href} className={active ? "selected" : ""} aria-current={active ? "page" : undefined} title={item.label}>
              <Icon name={item.icon} size={18} />
              {item.label}
              {item.badge ? (
                <span className="nav-badge" aria-label={`${item.badge} menunggu`}>
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
