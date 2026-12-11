"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../../lib/api-client.mjs";
import { accountRoles, queueRequirements, unwrapData } from "../../../lib/session.mjs";
import { useSession } from "../../../components/session-provider";
import WebviewSessionGate from "../../../components/webview-session-gate";
import SiteShell from "../../../components/site-shell";
import StudentQueueCard from "../../../components/student-queue-card";

function collectionRows(payload) {
  const rows = unwrapData(payload);
  return Array.isArray(rows)
    ? rows.map((row) => ({ ...row, ...(row?.attributes ?? {}) }))
    : [];
}

function QueueJoinList() {
  const { session } = useSession();
  const token = session?.token;
  const student = accountRoles(session?.user).includes("student");
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadQueues = useCallback(async () => {
    const response = await apiRequest("/api/queues", {
      token,
      query: {
        "pagination[page]": 1,
        "pagination[pageSize]": 100,
        "filters[queueState][$eq]": "open",
      },
    });
    setQueues(
      collectionRows(response).map((queue) => ({
        ...queue,
        queueRequirements: queueRequirements(queue.queueRequirements),
      })),
    );
  }, [token]);

  useEffect(() => {
    if (!student) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    loadQueues()
      .catch((requestError) => {
        if (active) setError(requestError.message || "Queues could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadQueues, student]);

  async function joinQueue(queue) {
    setBusyId(queue.documentId);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/queues/${encodeURIComponent(queue.documentId)}/join`, {
        method: "POST",
        token,
        json: {},
      });
      setNotice(`You joined ${queue.queueTitle}.`);
    } catch (requestError) {
      setError(requestError.message || "You could not join this queue.");
    } finally {
      setBusyId("");
    }
  }

  if (!student) {
    return (
      <SiteShell>
        <div className="notice notice-warning" role="alert">
          Queue joining is available to student accounts.
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <header className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">CAMPUS SERVICES</p>
          <h1>Join a queue</h1>
          <p className="muted-copy">Choose an open service queue at your campus.</p>
        </div>
        <button className="button button-secondary" disabled={loading} onClick={loadQueues} type="button">Refresh</button>
      </header>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      {loading ? (
        <div className="loading-panel">Loading open queues…</div>
      ) : queues.length === 0 ? (
        <div className="panel empty-panel">
          <strong>No open queues right now.</strong>
          <p>Check back later or refresh this page.</p>
        </div>
      ) : (
        <div className="embedded-queue-list">
          {queues.map((queue) => (
            <div className="panel embedded-queue-card" key={queue.documentId}>
              <StudentQueueCard
                date={queue.queueDate}
                requirements={queue.queueRequirements}
                title={queue.queueTitle}
              >
                <button className="button button-primary" disabled={busyId === queue.documentId} onClick={() => joinQueue(queue)} type="button">
                  {busyId === queue.documentId ? "Joining…" : "Join queue"}
                </button>
              </StudentQueueCard>
            </div>
          ))}
        </div>
      )}
    </SiteShell>
  );
}

export default function EmbeddedQueuesPage() {
  return (
    <WebviewSessionGate>
      <QueueJoinList />
    </WebviewSessionGate>
  );
}
