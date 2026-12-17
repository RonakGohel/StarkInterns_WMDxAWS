import { useState, useCallback } from "react";

// Section 4.2: "Fallback if auth blocks us: a simple role picker."
// This hook is that fallback — it's deliberately the ONLY thing a screen
// needs to know about "who am I" so swapping it for real Cognito groups
// later is a one-file change, not a rewrite of every page.
const STORAGE_KEY = "blanketrun_role_session";

export function useRole() {
  const [session, setSession] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  });

  const signIn = useCallback((role, { name, id } = {}) => {
    const next = { role, name: name || role, id: id || `${role}-${Date.now()}` };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  return { session, signIn, signOut };
}
