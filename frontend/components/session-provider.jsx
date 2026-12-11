"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "../lib/api-client.mjs";
import { SESSION_STORAGE_KEY, unwrapData } from "../lib/session.mjs";

const SessionContext = createContext(null);

function storedSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (typeof value?.token !== "string" || !value.token) return null;
    return {
      token: value.token,
      user: value.user && typeof value.user === "object" ? value.user : null,
    };
  } catch {
    return null;
  }
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(storedSession());
    setReady(true);
  }, []);

  const establishSession = useCallback((token, user) => {
    if (typeof token !== "string" || !token || (user && typeof user !== "object")) {
      throw new TypeError("The authentication response did not contain a valid session.");
    }
    const nextSession = { token, user: user ?? {} };
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const clearSession = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!session?.token) throw new Error("Your session has expired. Sign in again.");
    const response = unwrapData(
      await apiRequest("/api/auth-flow/me", { token: session.token }),
    );
    if (!response || typeof response !== "object") {
      throw new Error("The account response was invalid.");
    }
    const nextSession = {
      ...session,
      user: {
        ...response,
        ...(!Array.isArray(response.roles) && Array.isArray(session.user?.roles)
          ? { roles: session.user.roles }
          : {}),
      },
    };
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    return response;
  }, [session]);

  const value = useMemo(
    () => ({ session, ready, establishSession, clearSession, refreshUser }),
    [session, ready, establishSession, clearSession, refreshUser],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used within SessionProvider.");
  return value;
}

export function RequireSession({ children }) {
  const router = useRouter();
  const { session, ready, clearSession, refreshUser } = useSession();
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const verifiedToken = useRef(null);

  useEffect(() => {
    if (!ready) return;
    if (!session?.token) {
      router.replace("/");
      return;
    }
    if (verifiedToken.current === session.token) {
      setChecking(false);
      return;
    }

    let active = true;
    refreshUser()
      .then(() => {
        if (active) {
          verifiedToken.current = session.token;
          setError("");
          setChecking(false);
        }
      })
      .catch((requestError) => {
        if (!active) return;
        verifiedToken.current = null;
        clearSession();
        setError(requestError.message || "Your session could not be verified.");
        setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [ready, session?.token, refreshUser, clearSession, router]);

  if (!ready || checking) {
    return <div className="loading-panel">Checking your secure session…</div>;
  }
  if (error || !session?.token) {
    return (
      <div className="notice notice-error" role="alert">
        {error || "Sign in to continue."}
      </div>
    );
  }
  return children;
}
