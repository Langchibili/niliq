"use client";

import { SessionProvider } from "./session-provider";

export default function AppProviders({ children }) {
  return <SessionProvider>{children}</SessionProvider>;
}
