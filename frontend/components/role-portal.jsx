"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { accountRoles } from "../lib/session.mjs";
import { useSession } from "./session-provider";
import SiteShell from "./site-shell";

function PortalContent() {
  const router = useRouter();
  const { session } = useSession();
  const roles = accountRoles(session?.user);
  const canSeeAttendance = roles.some((role) => ["lecturer", "appAdmin"].includes(role));
  const canManageQueues = roles.some((role) => ["queueAdmin", "appAdmin"].includes(role));
  const canManageSettings = roles.some((role) => ["appAdmin", "universityAdmin", "branchAdmin"].includes(role));
  const canManageSettingsOnly = canManageSettings && !canManageQueues && !canSeeAttendance;

  useEffect(() => {
    if (canManageQueues && !canSeeAttendance) router.replace("/queues");
    else if (canSeeAttendance && !canManageQueues) router.replace("/attendance");
    else if (canManageSettingsOnly) router.replace("/settings");
  }, [canManageQueues, canManageSettingsOnly, canSeeAttendance, router]);

  return (
    <SiteShell>
      <header className="page-heading">
        <p className="eyebrow">YOUR NILIQ WORKSPACE</p>
        <h1>Choose where to go</h1>
        <p className="muted-copy">Your account has access to more than one campus workspace.</p>
      </header>
      <div className="portal-grid">
        {canSeeAttendance && (
          <Link className="portal-card" href="/attendance">
            <span className="portal-icon">↗</span>
            <span className="eyebrow">LECTURE RECORDS</span>
            <strong>See lecture attendances</strong>
            <span className="muted-copy">Browse lecture rosters and prepare print sheets.</span>
            <span className="portal-action">Open attendances <span aria-hidden="true">→</span></span>
          </Link>
        )}
        {canManageQueues && (
          <Link className="portal-card" href="/queues">
            <span className="portal-icon portal-icon-green">≋</span>
            <span className="eyebrow">STUDENT SERVICES</span>
            <strong>Manage queues</strong>
            <span className="muted-copy">Set up service queues and move the line forward.</span>
            <span className="portal-action">Open queues <span aria-hidden="true">→</span></span>
          </Link>
        )}
        {canManageSettingsOnly && (
          <Link className="portal-card" href="/settings">
            <span className="portal-icon portal-icon-green">⚙</span>
            <span className="eyebrow">POLICY & ACCESS</span>
            <strong>Campus settings</strong>
            <span className="muted-copy">Review effective policy values for your assigned scope.</span>
            <span className="portal-action">Open settings <span aria-hidden="true">→</span></span>
          </Link>
        )}
        {!canManageQueues && !canSeeAttendance && !canManageSettingsOnly && (
          <div className="empty-panel">
            <strong>No web workspace is enabled for this account.</strong>
            <p>Ask your campus administrator to check your assigned access.</p>
          </div>
        )}
      </div>
    </SiteShell>
  );
}

export default function RolePortal() {
  return <PortalContent />;
}
