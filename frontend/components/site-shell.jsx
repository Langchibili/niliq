"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "../lib/api-client.mjs";
import { accountRoles } from "../lib/session.mjs";
import { RequireSession, useSession } from "./session-provider";

const navigation = [
  { href: "/attendance", label: "Attendances", roles: ["lecturer", "appAdmin"] },
  { href: "/queues", label: "Queues", roles: ["queueAdmin", "appAdmin"] },
  { href: "/courses", label: "Courses", roles: ["lecturer", "appAdmin"] },
  { href: "/settings", label: "Settings", roles: ["appAdmin", "universityAdmin", "branchAdmin"] },
];

function ShellContent({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, clearSession } = useSession();
  const [signOutError, setSignOutError] = useState("");
  const roles = accountRoles(session?.user);
  const embedded = pathname.startsWith("/embed/");

  async function signOut() {
    setSignOutError("");
    try {
      await apiRequest("/api/auth-flow/sign-out", {
        method: "POST",
        token: session?.token,
      });
    } catch (error) {
      setSignOutError(error.message || "The server could not revoke this session.");
    } finally {
      clearSession();
      router.replace("/");
    }
  }

  return (
    <RequireSession>
      <div className={embedded ? "app-frame app-frame-embedded" : "app-frame"}>
        <aside className="sidebar">
          <Link className="brand-lockup" href="/portal" aria-label="NILIQ home">
            <span className="brand-mark">N</span>
            <span>
              <strong>NILIQ</strong>
              <small>Campus services</small>
            </span>
          </Link>
          <nav className="primary-nav" aria-label="Main navigation">
            {navigation
              .filter((item) => item.roles.some((role) => roles.includes(role)))
              .map((item) => (
                <Link
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={pathname === item.href ? "nav-link nav-link-active" : "nav-link"}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              ))}
          </nav>
          <div className="sidebar-foot">
            <span className="avatar">{(session?.user?.fullName || session?.user?.email || "N").slice(0, 1).toUpperCase()}</span>
            <div className="account-summary">
              <strong>{session?.user?.fullName || "Signed-in user"}</strong>
              <small>{session?.user?.email || "NILIQ account"}</small>
            </div>
            <button className="icon-button" onClick={signOut} type="button" aria-label="Sign out" title="Sign out">
              ↗
            </button>
          </div>
        </aside>
        <main className="main-panel">
          {signOutError && <div className="notice notice-warning">{signOutError}</div>}
          {children}
        </main>
      </div>
    </RequireSession>
  );
}

export default function SiteShell({ children }) {
  return <ShellContent>{children}</ShellContent>;
}
