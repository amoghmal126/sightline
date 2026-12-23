"use client";

import { useCallback, useEffect, useState } from "react";

export interface ClientUser {
  id: string;
  name: string;
  email: string;
}

export interface ClientSessionData {
  user: ClientUser;
}

type SessionListener = () => void;
const listeners = new Set<SessionListener>();

function notifySessionChanged() {
  for (const fn of listeners) fn();
}

export const signIn = {
  async email(input: { email: string; password: string }) {
    const res = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { user?: ClientUser; error?: string };
    if (!res.ok) {
      return { data: null, error: { message: data.error || "Sign in failed." } };
    }
    notifySessionChanged();
    return { data: { user: data.user }, error: null };
  },
};

export const signUp = {
  async email(input: { email: string; password: string; name: string }) {
    const res = await fetch("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { user?: ClientUser; error?: string };
    if (!res.ok) {
      return { data: null, error: { message: data.error || "Sign up failed." } };
    }
    notifySessionChanged();
    return { data: { user: data.user }, error: null };
  },
};

export async function signOut() {
  await fetch("/api/auth/sign-out", { method: "POST" });
  notifySessionChanged();
}

export function useSession() {
  const [data, setData] = useState<ClientSessionData | null>(null);
  const [isPending, setIsPending] = useState(true);

  const refetch = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/get-session", { cache: "no-store" });
      if (!res.ok) {
        setData(null);
      } else {
        const json = (await res.json()) as { user: ClientUser | null };
        setData(json.user ? { user: json.user } : null);
      }
    } catch {
      setData(null);
    } finally {
      setIsPending(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
    const handler = () => {
      void refetch();
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, [refetch]);

  return { data, isPending, refetch };
}
