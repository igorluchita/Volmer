"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { STAFF_ROLE_LABELS, staffCan, type StaffPermission, type StaffRole } from "@/lib/admin/permissions";

const links: Array<{ href: string; label: string; icon: string; permission: StaffPermission }> = [
  { href: "/volmeradmin/", label: "Prezentare", icon: "◫", permission: "dashboard.reception" },
  { href: "/volmeradmin/programari/", label: "Programări", icon: "▦", permission: "appointments.view" },
  { href: "/volmeradmin/clienti/", label: "Clienți", icon: "◎", permission: "clients.view" },
  { href: "/volmeradmin/probe/", label: "Aparate în probă", icon: "◉", permission: "trials.view" },
  { href: "/volmeradmin/validare/", label: "Vouchere", icon: "⌁", permission: "vouchers.validate" },
  { href: "/volmeradmin/sistem/", label: "Sistem", icon: "⚙", permission: "system.technical" },
];

export function AdminShell({ children, user }: { children: ReactNode; user: { username: string; role: StaffRole } }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/vouchers/staff/logout/", { method: "POST" }).catch(() => {});
    router.replace("/volmeradmin/");
    router.refresh();
  }

  return <div className="admin-app">
    <aside className="admin-sidebar">
      <Link className="admin-wordmark" href="/volmeradmin/" aria-label="Volmer Command Center">
        <span className="admin-wordmark-mark">V</span>
        <span><strong>VOLMER</strong><small>COMMAND CENTER</small></span>
      </Link>
      <div className="admin-sidebar-label">ACTIVITATE</div>
      <nav className="admin-nav" aria-label="Navigare centru de control">
        {links.filter((link) => staffCan(user.role, link.permission)).map((link) => {
          const active = link.href === "/volmeradmin/" ? pathname === link.href : pathname.startsWith(link.href);
          return <Link key={link.href} href={link.href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
            <span className="admin-nav-icon" aria-hidden="true">{link.icon}</span><span>{link.label}</span>
          </Link>;
        })}
      </nav>
      <div className="admin-sidebar-bottom">
        <div className="admin-user-card"><span className="admin-user-avatar">{user.username.slice(0, 1).toUpperCase()}</span><span><strong>{user.username}</strong><small>{STAFF_ROLE_LABELS[user.role]}</small></span></div>
        <button className="admin-logout" type="button" onClick={signOut}>Ieșire din cont <span aria-hidden="true">↗</span></button>
      </div>
    </aside>
    <main className="admin-main">
      <header className="admin-topbar"><div><span className="admin-topbar-mobile">VOLMER</span><span className="admin-topbar-label">Spațiu operațional</span></div><div className="admin-topbar-right"><span className="admin-status-dot" />Sistem intern</div></header>
      <div className="admin-content">{children}</div>
    </main>
  </div>;
}
