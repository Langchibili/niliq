"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../lib/api-client.mjs";
import { accountRoles, unwrapData } from "../lib/session.mjs";
import SiteShell from "./site-shell";
import { useSession } from "./session-provider";

const POLICY_SETTINGS = [
  {
    key: "allowAttendanceTaking",
    label: "Allow attendance taking",
    description: "When off, new attendance sessions cannot be started.",
    editable: true,
  },
  {
    key: "allowQueueManagement",
    label: "Allow queue management",
    description: "When off, students cannot join queues and new queues cannot be created.",
    editable: false,
  },
  {
    key: "takeAttendanceWithoutGeofencingVenue",
    label: "Allow attendance without venue GPS",
    description: "When on, GPS venue verification is not required.",
    editable: true,
  },
  {
    key: "takeAttendanceWithoutBluetooth",
    label: "Allow attendance without Bluetooth",
    description: "When on, Bluetooth proximity verification is not required.",
    editable: true,
  },
  {
    key: "takeAttendanceWithoutImageRecognition",
    label: "Allow attendance without face recognition",
    description: "When on, face recognition is not required for own-device check-in.",
    editable: true,
  },
];

const EDITABLE_KEYS = POLICY_SETTINGS.filter((setting) => setting.editable).map((setting) => setting.key);

function collectionRows(payload) {
  const rows = unwrapData(payload);
  return Array.isArray(rows)
    ? rows.map((row) => ({ ...row, ...(row?.attributes ?? {}) }))
    : [];
}

function targetDocumentId(value) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value?.documentId ? String(value.documentId) : "";
}

function normalizedSettings(payload) {
  const root = unwrapData(payload);
  const values = root?.effective ?? root?.settings ?? root?.values ?? root;
  const sources = root?.sourceLevels ?? root?.sources ?? root?.levels ?? {};
  const normalized = {};
  for (const { key } of POLICY_SETTINGS) {
    const raw = values?.[key];
    if (typeof raw === "boolean") {
      normalized[key] = { value: raw, source: sources?.[key] ?? null };
    } else if (raw && typeof raw === "object" && typeof raw.value === "boolean") {
      normalized[key] = {
        value: raw.value,
        source: raw.sourceLevel ?? raw.level ?? sources?.[key] ?? null,
      };
    } else {
      normalized[key] = { value: null, source: sources?.[key] ?? null };
    }
  }
  return normalized;
}

function readableLevel(level) {
  if (typeof level !== "string" || !level) return "Source not supplied";
  const label = level === "admn-setting" ? "Platform" : level;
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
}

export default function PolicySettings() {
  const { session } = useSession();
  const token = session?.token;
  const roles = accountRoles(session?.user);
  const appAdmin = roles.includes("appAdmin");
  const branchAdmin = roles.includes("branchAdmin");
  const universityAdmin = roles.includes("universityAdmin");
  const allowed = appAdmin || branchAdmin || universityAdmin;
  const [scopeLevel, setScopeLevel] = useState(branchAdmin ? "branch" : "university");
  const [targetId, setTargetId] = useState("");
  const [branches, setBranches] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [effective, setEffective] = useState(null);
  const [draft, setDraft] = useState({});
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const settingsRequestId = useRef(0);

  const ownBranchId = targetDocumentId(
    session?.user?.branchDocumentId ?? session?.user?.branch,
  );
  const ownUniversityId = targetDocumentId(
    session?.user?.universityDocumentId ?? session?.user?.university,
  );
  const isLockedScope = !appAdmin;

  useEffect(() => {
    if (appAdmin) return;
    if (branchAdmin) {
      setScopeLevel("branch");
      setTargetId(ownBranchId);
    } else if (universityAdmin) {
      setScopeLevel("university");
      setTargetId(ownUniversityId);
    }
  }, [appAdmin, branchAdmin, ownBranchId, ownUniversityId, universityAdmin]);

  useEffect(() => {
    if (!appAdmin) return;
    let active = true;
    setLoadingTargets(true);
    Promise.all([
      apiRequest("/api/branches", {
        token,
        query: { "pagination[page]": 1, "pagination[pageSize]": 100 },
      }).then(collectionRows),
      apiRequest("/api/universities", {
        token,
        query: { "pagination[page]": 1, "pagination[pageSize]": 100 },
      }).then(collectionRows),
    ])
      .then(([branchRows, universityRows]) => {
        if (active) {
          setBranches(branchRows);
          setUniversities(universityRows);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Settings scopes could not be loaded.");
      })
      .finally(() => {
        if (active) setLoadingTargets(false);
      });
    return () => {
      active = false;
    };
  }, [appAdmin, token]);

  const targetOptions = useMemo(
    () => (scopeLevel === "branch" ? branches : universities),
    [branches, scopeLevel, universities],
  );
  const targetName = useMemo(() => {
    const target = targetOptions.find((item) => item.documentId === targetId);
    return target?.branchName || target?.universityName || targetId;
  }, [targetId, targetOptions]);

  const loadSettings = useCallback(async () => {
    const requestId = settingsRequestId.current + 1;
    settingsRequestId.current = requestId;
    if (!targetId) {
      setEffective(null);
      setDraft({});
      setLoadingSettings(false);
      return;
    }
    setLoadingSettings(true);
    setError("");
    try {
      const path =
        scopeLevel === "branch"
          ? `/api/settings/effective/${encodeURIComponent(targetId)}`
          : `/api/settings/effective/university/${encodeURIComponent(targetId)}`;
      const response = await apiRequest(path, { token });
      const values = normalizedSettings(response);
      if (settingsRequestId.current === requestId) {
        setEffective(values);
        setDraft(Object.fromEntries(EDITABLE_KEYS.map((key) => [key, values[key].value])));
      }
    } catch (requestError) {
      if (settingsRequestId.current === requestId) {
        setEffective(null);
        setDraft({});
        setError(requestError.message || "Effective settings could not be loaded.");
      }
    } finally {
      if (settingsRequestId.current === requestId) setLoadingSettings(false);
    }
  }, [scopeLevel, targetId, token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function saveSettings(event) {
    event.preventDefault();
    if (EDITABLE_KEYS.some((key) => typeof draft[key] !== "boolean")) {
      setError("The backend did not return every editable policy value. Refresh before saving.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const path =
        scopeLevel === "branch"
          ? `/api/settings/branch/${encodeURIComponent(targetId)}/strictness`
          : `/api/settings/university/${encodeURIComponent(targetId)}/strictness`;
      await apiRequest(path, {
        method: "PUT",
        token,
        json: Object.fromEntries(EDITABLE_KEYS.map((key) => [key, draft[key]])),
      });
      await loadSettings();
      setNotice("Policy settings saved for this scope.");
    } catch (requestError) {
      setError(requestError.message || "Policy settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteShell>
      <header className="page-heading heading-with-action">
        <div>
          <p className="eyebrow">POLICY & ACCESS</p>
          <h1>Campus settings</h1>
          <p className="muted-copy">Review effective policy values and where each setting comes from.</p>
        </div>
        <button className="button button-secondary" disabled={!targetId || loadingSettings || busy} onClick={loadSettings} type="button">
          Refresh settings
        </button>
      </header>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      {!allowed ? (
        <div className="panel empty-panel">
          <strong>Settings are read-only for this account.</strong>
          <p>Only an app admin, university admin, or branch admin can access policy settings.</p>
        </div>
      ) : (
        <>
          <section className="panel scope-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">SETTINGS SCOPE</p>
                <h2>{isLockedScope ? "Your assigned scope" : "Choose a scope"}</h2>
              </div>
            </div>
            <div className="scope-controls">
              <label className="field">
                <span>Level</span>
                <select
                  disabled={isLockedScope}
                  onChange={(event) => {
                    setScopeLevel(event.target.value);
                    setTargetId("");
                    setEffective(null);
                    setError("");
                    setNotice("");
                  }}
                  value={scopeLevel}
                >
                  <option value="university">University</option>
                  <option value="branch">Branch</option>
                </select>
              </label>
              <label className="field">
                <span>{scopeLevel === "branch" ? "Branch" : "University"}</span>
                {appAdmin ? (
                  <select
                    disabled={loadingTargets}
                    onChange={(event) => {
                      setTargetId(event.target.value);
                      setError("");
                      setNotice("");
                    }}
                    value={targetId}
                  >
                    <option value="">Select a {scopeLevel}</option>
                    {targetOptions.map((target) => (
                      <option key={target.documentId} value={target.documentId}>
                        {target.branchName || target.universityName || target.documentId}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input aria-readonly="true" readOnly value={targetName || "Your assigned scope is not available"} />
                )}
              </label>
            </div>
            {!targetId && !loadingTargets && (
              <p className="muted-copy scope-help">
                {isLockedScope
                  ? "Your verified account profile did not provide its assigned scope. Contact an administrator; no scope is selected."
                  : "Choose a scope to load the effective policy values."}
              </p>
            )}
          </section>

          {loadingSettings && <div className="loading-panel">Resolving effective settings…</div>}
          {effective && !loadingSettings && (
            <form className="panel settings-panel" onSubmit={saveSettings}>
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">EFFECTIVE POLICY</p>
                  <h2>{targetName || scopeLevel}</h2>
                </div>
                <span className="scope-badge">{scopeLevel} scope</span>
              </div>
              <div className="setting-list">
                {POLICY_SETTINGS.map((setting) => {
                  const value = effective[setting.key];
                  return (
                    <div className="setting-row" key={setting.key}>
                      <div className="setting-copy">
                        <strong>{setting.label}</strong>
                        <p>{setting.description}</p>
                        <small>
                          Effective value: {typeof value.value === "boolean" ? value.value ? "On" : "Off" : "Not returned"}
                          {" · "}Source: {readableLevel(value.source)}
                        </small>
                      </div>
                      <label className="toggle-control">
                        <input
                          checked={draft[setting.key] === true}
                          disabled={!setting.editable || typeof draft[setting.key] !== "boolean" || busy}
                          onChange={(event) => setDraft((current) => ({ ...current, [setting.key]: event.target.checked }))}
                          type="checkbox"
                        />
                        <span className="toggle-track" aria-hidden="true" />
                        <span className="toggle-value">
                          {!setting.editable
                            ? "Read-only"
                            : typeof draft[setting.key] === "boolean"
                              ? draft[setting.key] ? "Override on" : "Override off"
                              : "Not returned"}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
              <div className="settings-actions">
                <p className="muted-copy">Saving applies the four editable attendance policies at this scope. Queue management is shown as read-only.</p>
                <button className="button button-primary" disabled={busy || loadingSettings} type="submit">
                  {busy ? "Saving…" : "Save attendance policies"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </SiteShell>
  );
}
