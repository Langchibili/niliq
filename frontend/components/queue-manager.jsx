"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../lib/api-client.mjs";
import {
  accountRoles,
  normalizeQueueEntries,
  queueRequirements,
  unwrapData,
  validateQueueDraft,
} from "../lib/session.mjs";
import { useSession } from "./session-provider";
import SiteShell from "./site-shell";
import StudentQueueCard, { StudentQueueRequirements } from "./student-queue-card";

function collectionRows(payload) {
  const rows = unwrapData(payload);
  return Array.isArray(rows)
    ? rows.map((row) => ({ ...row, ...(row?.attributes ?? {}) }))
    : [];
}

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function remainingNoShow(entry, minutes, now) {
  if (!entry?.calledAt && !entry?.queueEntryCalledAt) return null;
  const calledAt = Date.parse(entry.calledAt ?? entry.queueEntryCalledAt);
  if (!Number.isFinite(calledAt)) return null;
  return Math.max(0, Math.ceil((calledAt + minutes * 60_000 - now) / 1000));
}

export default function QueueManager() {
  const { session } = useSession();
  const token = session?.token;
  const roles = accountRoles(session?.user);
  const canEdit = roles.some((role) => ["queueAdmin", "appAdmin"].includes(role));
  const isAppAdmin = roles.includes("appAdmin");
  const [queues, setQueues] = useState([]);
  const [branches, setBranches] = useState([]);
  const [entries, setEntries] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [requirements, setRequirements] = useState([]);
  const [newRequirement, setNewRequirement] = useState("");
  const [editId, setEditId] = useState("");
  const [entriesAvailable, setEntriesAvailable] = useState(true);
  const [entriesPolling, setEntriesPolling] = useState(false);
  const [now, setNow] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const activeQueueId = useRef(selectedId);
  activeQueueId.current = selectedId;

  useEffect(() => {
    setDate(localDate());
    setNow(Date.now());
  }, []);

  const selectedQueue = useMemo(
    () => queues.find((queue) => queue.documentId === selectedId),
    [queues, selectedId],
  );
  const calledEntry = entries.find((entry) => entry.queueEntryState === "called" || entry.state === "called");
  const waitingEntries = entries.filter((entry) => entry.queueEntryState === "waiting" || entry.state === "waiting");
  const noShowMinutes = Number(selectedQueue?.queueNoShowMinutes ?? 0.5);
  const timer = remainingNoShow(calledEntry, noShowMinutes, now);

  const loadQueues = useCallback(async () => {
    const response = await apiRequest("/api/queues", {
      token,
      query: { "pagination[page]": 1, "pagination[pageSize]": 100 },
    });
    const rows = collectionRows(response).map((queue) => ({
      ...queue,
      queueRequirements: queueRequirements(queue.queueRequirements),
    }));
    setQueues(rows);
    if (selectedId && !rows.some((queue) => queue.documentId === selectedId)) {
      setSelectedId("");
    }
    return rows;
  }, [selectedId, token]);

  const loadEntries = useCallback(async (queueId) => {
    if (!queueId) {
      setEntries([]);
      setEntriesAvailable(true);
      setEntriesPolling(false);
      return;
    }
    try {
      const response = await apiRequest(`/api/queues/${encodeURIComponent(queueId)}/entries`, {
        token,
        query: { "pagination[page]": 1, "pagination[pageSize]": 100 },
      });
      if (activeQueueId.current === queueId) {
        setEntries(normalizeQueueEntries(response));
        setEntriesAvailable(true);
        setEntriesPolling(true);
      }
    } catch (requestError) {
      if (activeQueueId.current === queueId) {
        setEntries([]);
        setEntriesAvailable(requestError.status !== 404);
        setEntriesPolling(false);
      }
      if (requestError.status !== 404) throw requestError;
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadQueues(),
      isAppAdmin
        ? apiRequest("/api/branches", {
            token,
            query: { "pagination[page]": 1, "pagination[pageSize]": 100 },
          }).then(collectionRows)
        : Promise.resolve([]),
    ])
      .then(([rows, branchRows]) => {
        if (!active) return;
        setBranches(branchRows);
        const ownBranch =
          session?.user?.branchDocumentId ??
          session?.user?.branch?.documentId ??
          session?.user?.branchId ??
          "";
        setBranchId((current) => current || String(ownBranch));
        if (!selectedId && rows.length > 0) setSelectedId(rows[0].documentId);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Queues could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadQueues, isAppAdmin, selectedId, session?.user, token]);

  useEffect(() => {
    if (!selectedId) {
      setEntries([]);
      setEntriesAvailable(true);
      setEntriesPolling(false);
      return;
    }
    let active = true;
    loadEntries(selectedId).catch((requestError) => {
      if (active) setError(requestError.message || "Queue entries could not be loaded.");
    });
    return () => {
      active = false;
    };
  }, [loadEntries, selectedId]);

  useEffect(() => {
    if (!selectedId || !entriesAvailable || !entriesPolling) return undefined;
    const interval = window.setInterval(() => {
      loadEntries(selectedId).catch((requestError) => {
        setError(requestError.message || "The live queue could not be refreshed.");
      });
    }, 5000);
    return () => window.clearInterval(interval);
  }, [entriesAvailable, entriesPolling, loadEntries, selectedId]);

  useEffect(() => {
    if (!calledEntry) return undefined;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [calledEntry]);

  function resetForm() {
    setEditId("");
    setTitle("");
    setRequirements([]);
    setNewRequirement("");
    setDate(localDate());
    setNotice("");
  }

  function addRequirement(value = newRequirement) {
    const normalized = value.trim();
    if (!normalized) return;
    if (requirements.some((item) => item.toLowerCase() === normalized.toLowerCase())) {
      setError("That requirement is already listed.");
      return;
    }
    if (requirements.length >= 20) {
      setError("Add no more than 20 requirements.");
      return;
    }
    setRequirements((current) => [...current, normalized]);
    setNewRequirement("");
    setError("");
  }

  function moveRequirement(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= requirements.length) return;
    setRequirements((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function beginEdit(queue) {
    setSelectedId(queue.documentId);
    setEditId(queue.documentId);
    setTitle(queue.queueTitle || "");
    setRequirements(queueRequirements(queue.queueRequirements));
    setDate(queue.queueDate || localDate());
    setError("");
    setNotice("");
  }

  async function saveQueue(event) {
    event.preventDefault();
    const validation = validateQueueDraft(title, requirements);
    if (validation) {
      setError(validation);
      return;
    }
    if (!editId && !branchId) {
      setError("Select the branch that will run this queue.");
      return;
    }
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const data = {
        queueTitle: title.trim(),
        queueRequirements: requirements.map((text, order) => ({ text, order })),
        ...(!editId
          ? {
              queueDate: date,
              queueBranch: { connect: [branchId] },
            }
          : {}),
      };
      await apiRequest(
        editId ? `/api/queues/${encodeURIComponent(editId)}` : "/api/queues",
        {
          method: editId ? "PUT" : "POST",
          token,
          json: { data },
        },
      );
      await loadQueues();
      const message = editId ? "Queue details saved." : "Queue created.";
      resetForm();
      setNotice(message);
    } catch (requestError) {
      setError(requestError.message || "The queue could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function advanceQueue() {
    if (!selectedId) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await apiRequest(`/api/queues/${encodeURIComponent(selectedId)}/next`, {
        method: "POST",
        token,
        json: {},
      });
      await loadEntries(selectedId);
      setNotice("The next student has been called.");
    } catch (requestError) {
      setError(requestError.message || "The next student could not be called.");
    } finally {
      setBusy(false);
    }
  }

  async function markDone(entry) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await apiRequest(`/api/queue-entries/${encodeURIComponent(entry.documentId)}/done`, {
        method: "POST",
        token,
        json: {},
      });
      await loadEntries(selectedId);
      setNotice("Student marked as served.");
    } catch (requestError) {
      setError(requestError.message || "The queue entry could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function refreshLine() {
    setError("");
    try {
      await Promise.all([loadQueues(), loadEntries(selectedId)]);
    } catch (requestError) {
      setError(requestError.message || "The queue could not be refreshed.");
    }
  }

  const previewRequirements = requirements;

  return (
    <SiteShell>
      <header className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">STUDENT SERVICES</p>
          <h1>Queue management</h1>
          <p className="muted-copy">Create a service line, see who is waiting, and keep the next step moving.</p>
        </div>
        <button className="button button-secondary" disabled={loading || busy} onClick={refreshLine} type="button">
          Refresh line
        </button>
      </header>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      {loading ? (
        <div className="loading-panel">Loading queues…</div>
      ) : (
        <div className="workspace-grid queue-workspace">
          <section className="panel queue-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">LIVE QUEUES</p>
                <h2>Today’s service lines</h2>
              </div>
              <span className="count-pill">{queues.length}</span>
            </div>
            {queues.length === 0 ? (
              <div className="empty-panel">
                <strong>No queues yet</strong>
                <p>Create a queue for your campus to get started.</p>
              </div>
            ) : (
              <div className="queue-list">
                {queues.map((queue) => {
                  const reqs = queueRequirements(queue.queueRequirements);
                  return (
                    <button
                      className={selectedId === queue.documentId ? "queue-list-item queue-list-item-active" : "queue-list-item"}
                      key={queue.documentId}
                      onClick={() => {
                        setSelectedId(queue.documentId);
                        setNotice("");
                      }}
                      type="button"
                    >
                      <span className="queue-list-top">
                        <strong>{queue.queueTitle}</strong>
                        <span className={`state-pill state-${queue.queueState || "open"}`}>{queue.queueState || "open"}</span>
                      </span>
                      <span className="queue-list-date">{queue.queueDate || "Date not supplied"}</span>
                      {reqs.length > 0 && <span className="queue-list-requirements">{reqs.length} listed requirements</span>}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedQueue && (
              <div className="selected-queue-details">
                <div className="panel-heading compact-heading">
                  <div>
                    <p className="eyebrow">CURRENT QUEUE</p>
                    <h2>{selectedQueue.queueTitle}</h2>
                  </div>
                  {canEdit && (
                    <button className="text-button" onClick={() => beginEdit(selectedQueue)} type="button">
                      Edit details
                    </button>
                  )}
                </div>
                <StudentQueueRequirements requirements={queueRequirements(selectedQueue.queueRequirements)} />
                <p className="timer-note">
                  No-show wait · {Number.isFinite(noShowMinutes) ? noShowMinutes : 0.5} min
                </p>
                {!entriesAvailable ? (
                  <div className="notice notice-warning">
                    Live entries could not be loaded. Refresh the page or try again.
                  </div>
                ) : (
                  <>
                    <div className="line-head">
                      <h3>Waiting line</h3>
                      <span>{entries.length} active</span>
                    </div>
                    {calledEntry ? (
                      <article className="called-card">
                        <div>
                          <span className="eyebrow">NOW SERVING</span>
                          <strong>{calledEntry.studentName || calledEntry.fullName || "Student"}</strong>
                          <small>{calledEntry.studentNumber || ""}</small>
                        </div>
                        <div className="called-timer" aria-label="No-show time remaining">
                          {timer === null ? "—" : `${Math.floor(timer / 60)}:${String(timer % 60).padStart(2, "0")}`}
                        </div>
                        {canEdit && (
                          <button
                            className="button button-primary"
                            disabled={busy}
                            onClick={() => markDone(calledEntry)}
                            type="button"
                          >
                            Mark done
                          </button>
                        )}
                      </article>
                    ) : (
                      <div className="empty-line">
                        <span className="empty-dot" />
                        <span>No student is being served right now.</span>
                      </div>
                    )}
                    {waitingEntries.length > 0 ? (
                      <ol className="waiting-list">
                        {waitingEntries.map((entry, index) => (
                          <li key={entry.documentId || `${entry.position}-${index}`}>
                            <span className="position-number">{entry.position ?? index + 1}</span>
                            <span>
                              <strong>{entry.studentName || entry.fullName || "Waiting student"}</strong>
                              <small>{entry.studentNumber || "In line"}</small>
                            </span>
                            <span className="entry-state">Waiting</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="muted-copy">The waiting line is clear.</p>
                    )}
                    {canEdit && !calledEntry && waitingEntries.length > 0 && (
                      <button className="button button-primary" disabled={busy} onClick={advanceQueue} type="button">
                        Call next student
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </section>

          <section className="panel form-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">{canEdit ? "QUEUE SETUP" : "QUEUE DETAILS"}</p>
                <h2>{editId ? "Edit queue" : "Create a queue"}</h2>
              </div>
            </div>
            {!canEdit ? (
              <div className="notice notice-warning">Your account can view queues but cannot edit them.</div>
            ) : (
              <form className="form-stack" onSubmit={saveQueue}>
                <label className="field">
                  <span>Queue title</span>
                  <input
                    maxLength={120}
                    minLength={3}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Registration for first years"
                    required
                    value={title}
                  />
                </label>
                {!editId && (
                  <>
                    <label className="field">
                      <span>Branch</span>
                      {isAppAdmin ? (
                        <select onChange={(event) => setBranchId(event.target.value)} required value={branchId}>
                          <option value="">Select a branch</option>
                          {branches.map((branch) => (
                            <option key={branch.documentId} value={branch.documentId}>
                              {branch.branchName || branch.documentId}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input disabled value={session?.user?.branchName || "Your assigned branch"} />
                      )}
                    </label>
                    <label className="field">
                      <span>Queue date</span>
                      <input onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
                    </label>
                  </>
                )}
                <div className="field">
                  <span>Requirements <small className="field-hint">Optional · up to 20 items</small></span>
                  <div className="inline-input">
                    <input
                      aria-label="Add a requirement"
                      maxLength={100}
                      onChange={(event) => setNewRequirement(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addRequirement();
                        }
                      }}
                      placeholder="For example, NRC"
                      value={newRequirement}
                    />
                    <button className="button button-secondary" onClick={() => addRequirement()} type="button">
                      Add item
                    </button>
                  </div>
                  <div className="suggestion-row" aria-label="Quick-add suggestions">
                    {["NRC", "Result slip"].map((item) => (
                      <button className="suggestion-chip" key={item} onClick={() => addRequirement(item)} type="button">
                        + {item}
                      </button>
                    ))}
                  </div>
                  {requirements.length > 0 && (
                    <ol className="requirement-editor">
                      {requirements.map((item, index) => (
                        <li key={`${item}-${index}`}>
                          <span className="position-number">{index + 1}</span>
                          <span>{item}</span>
                          <div className="reorder-controls">
                            <button aria-label={`Move ${item} up`} disabled={index === 0} onClick={() => moveRequirement(index, -1)} type="button">↑</button>
                            <button aria-label={`Move ${item} down`} disabled={index === requirements.length - 1} onClick={() => moveRequirement(index, 1)} type="button">↓</button>
                            <button aria-label={`Remove ${item}`} onClick={() => setRequirements((current) => current.filter((_, itemIndex) => itemIndex !== index))} type="button">×</button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <div>
                  <p className="eyebrow">STUDENT PREVIEW</p>
                  <div className="student-preview">
                    <StudentQueueCard
                      date={date}
                      requirements={previewRequirements}
                      title={title.trim() || "Your queue title"}
                    >
                      <button className="button button-primary preview-join-button" disabled type="button">Join queue</button>
                    </StudentQueueCard>
                  </div>
                </div>
                <div className="button-row">
                  <button className="button button-primary" disabled={busy} type="submit">
                    {busy ? "Saving…" : editId ? "Save changes" : "Create queue"}
                  </button>
                  {editId && (
                    <button className="button button-secondary" disabled={busy} onClick={resetForm} type="button">
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </SiteShell>
  );
}
