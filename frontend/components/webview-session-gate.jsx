"use client";

import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/api-client.mjs";
import { unwrapData } from "../lib/session.mjs";
import { useSession } from "./session-provider";

export default function WebviewSessionGate({ children }) {
  const { establishSession } = useSession();
  const acceptedToken = useRef("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function receiveSession(event) {
      if (
        (event.source !== window && event.source !== window.parent) ||
        (event.origin !== window.location.origin && event.origin !== "null")
      ) {
        return;
      }
      let message = event.data;
      if (typeof message === "string") {
        try {
          message = JSON.parse(message);
        } catch {
          return;
        }
      }
      if (
        !message ||
        message.type !== "niliq:session" ||
        typeof message.token !== "string" ||
        !message.token ||
        message.token === acceptedToken.current
      ) {
        return;
      }

      acceptedToken.current = message.token;
      setError("");
      try {
        const account = unwrapData(
          await apiRequest("/api/auth-flow/me", { token: message.token }),
        );
        if (!account || typeof account !== "object") {
          throw new Error("The account response was invalid.");
        }
        if (!active) return;
        establishSession(message.token, account);
        setReady(true);
      } catch (requestError) {
        acceptedToken.current = "";
        if (active) setError(requestError.message || "The app session could not be verified.");
      }
    }

    window.addEventListener("message", receiveSession);
    const readyMessage = JSON.stringify({ type: "niliq:ready" });
    if (window.ReactNativeWebView?.postMessage) {
      window.ReactNativeWebView.postMessage(readyMessage);
    } else if (window.parent !== window) {
      window.parent.postMessage({ type: "niliq:ready" }, window.location.origin);
    }
    return () => {
      active = false;
      window.removeEventListener("message", receiveSession);
    };
  }, [establishSession]);

  if (error) {
    return <main className="embed-page"><div className="notice notice-error" role="alert">{error}</div></main>;
  }
  if (!ready) {
    return <main className="embed-page"><div className="loading-panel">Waiting for the app’s secure session…</div></main>;
  }
  return children;
}
