"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "../lib/api-client.mjs";
import { accountRoles, unwrapData } from "../lib/session.mjs";
import { useSession } from "./session-provider";

export default function LoginForm() {
  const router = useRouter();
  const { establishSession } = useSession();
  const [mode, setMode] = useState("staff");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [codeRequested, setCodeRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function requestCode(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await apiRequest("/api/auth-flow/request-otp", {
        method: "POST",
        json: { channel: "email", purpose: "staff_login", identifier: email.trim() },
      });
      setCodeRequested(true);
      setMessage("If this account is eligible, a verification code has been sent to its email.");
    } catch (requestError) {
      setError(requestError.message || "The verification code could not be requested.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const path =
        mode === "queueAdmin"
          ? "/api/auth-flow/sign-in/queue-admin"
          : "/api/auth-flow/sign-in/staff";
      const payload = {
        email: email.trim(),
        code: code.trim(),
        ...(mode === "queueAdmin" ? { fullName: fullName.trim() } : {}),
      };
      const response = unwrapData(
        await apiRequest(path, { method: "POST", json: payload }),
      );
      if (!response?.jwt || !response?.user) {
        throw new Error("The authentication response did not contain a session.");
      }
      const roles = accountRoles(response.user);
      const verifiedUser =
        mode === "queueAdmin"
          ? { ...response.user, roles: [...new Set([...roles, "queueAdmin"])] }
          : response.user;
      const verifiedRoles = accountRoles(verifiedUser);
      establishSession(response.jwt, verifiedUser);
      if (verifiedRoles.includes("queueAdmin") && verifiedRoles.some((role) => ["lecturer", "appAdmin"].includes(role))) {
        router.replace("/portal");
      } else if (verifiedRoles.includes("queueAdmin")) {
        router.replace("/queues");
      } else if (verifiedRoles.some((role) => ["lecturer", "appAdmin"].includes(role))) {
        router.replace("/attendance");
      } else {
        router.replace("/portal");
      }
    } catch (requestError) {
      setError(requestError.message || "Sign-in failed. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <Link className="brand-lockup auth-brand" href="/">
          <span className="brand-mark">N</span>
          <span>
            <strong>NILIQ</strong>
            <small>Campus services</small>
          </span>
        </Link>
        <p className="eyebrow">WELCOME BACK</p>
        <h1 id="login-title">Sign in to NILIQ</h1>
        <p className="muted-copy">Access lecture attendance records or manage a campus queue.</p>

        <div className="auth-mode" role="group" aria-label="Account type">
          <button
            aria-pressed={mode === "staff"}
            className={mode === "staff" ? "mode-option selected" : "mode-option"}
            onClick={() => {
              setMode("staff");
              setError("");
            }}
            type="button"
          >
            Lecturer or school admin
          </button>
          <button
            aria-pressed={mode === "queueAdmin"}
            className={mode === "queueAdmin" ? "mode-option selected" : "mode-option"}
            onClick={() => {
              setMode("queueAdmin");
              setError("");
            }}
            type="button"
          >
            Queue admin
          </button>
        </div>

        <form className="form-stack" onSubmit={codeRequested ? verifyCode : requestCode}>
          {mode === "queueAdmin" && (
            <label className="field">
              <span>Full name</span>
              <input
                autoComplete="name"
                maxLength={120}
                onChange={(event) => setFullName(event.target.value)}
                required
                value={fullName}
              />
            </label>
          )}
          <label className="field">
            <span>Work email</span>
            <input
              autoComplete="email"
              inputMode="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          {codeRequested && (
            <label className="field">
              <span>Email verification code</span>
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                pattern="[0-9]{6}"
                required
                value={code}
              />
            </label>
          )}
          {message && <div className="notice notice-success" role="status">{message}</div>}
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          <button className="button button-primary button-wide" disabled={busy} type="submit">
            {busy
              ? "Please wait…"
              : codeRequested
                ? "Verify and sign in"
                : "Send verification code"}
          </button>
          {codeRequested && (
            <button
              className="text-button"
              disabled={busy}
              onClick={() => {
                setCodeRequested(false);
                setCode("");
                setMessage("");
              }}
              type="button"
            >
              Use a different email
            </button>
          )}
        </form>
        <p className="auth-footnote">A verification code is required. No password is stored by this web app.</p>
      </section>
      <div className="auth-side">
        <div className="auth-side-content">
          <span className="auth-side-label">ATTENDANCE · QUEUES · CAMPUS</span>
          <h2>One place to keep campus services moving.</h2>
          <p>Access attendance records and keep student queues organized with the right campus team.</p>
          <div className="auth-stat-row">
            <span><strong>01</strong> Secure sign-in</span>
            <span><strong>02</strong> Role-based access</span>
          </div>
        </div>
        <span className="auth-decoration decoration-one" />
        <span className="auth-decoration decoration-two" />
      </div>
    </main>
  );
}
