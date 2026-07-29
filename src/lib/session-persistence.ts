// "Keep me logged in" behavior.
// If the user unchecks it, we sign them out as soon as every browser tab
// for this app is closed. The Supabase client itself keeps using
// localStorage (so refresh still works within the same session), but on the
// first load in a brand new browser tab session we detect the "sign out on
// close" flag and clear the session before AuthGate reads it.
import { supabase } from "@/integrations/supabase/client";

const KEEP_KEY = "fg-keep-signed-in";      // localStorage: "1" or "0"
const ALIVE_KEY = "fg-tab-alive";          // sessionStorage: set while any tab open
const CLEARED_KEY = "fg-session-cleared";  // sessionStorage: idempotency guard

export function setKeepSignedIn(keep: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEEP_KEY, keep ? "1" : "0");
  // Mark this tab session as alive so we don't immediately sign back out.
  sessionStorage.setItem(ALIVE_KEY, "1");
}

export function getKeepSignedIn(): boolean {
  if (typeof window === "undefined") return true;
  const v = localStorage.getItem(KEEP_KEY);
  // Default to true (safer for existing users).
  return v === null ? true : v === "1";
}

/** Call once on client boot BEFORE reading the Supabase session. */
export async function enforceSessionPersistence() {
  if (typeof window === "undefined") return;
  const keep = getKeepSignedIn();
  const tabAlive = sessionStorage.getItem(ALIVE_KEY) === "1";
  const alreadyCleared = sessionStorage.getItem(CLEARED_KEY) === "1";
  // Fresh browser tab session AND user opted out of persistence → clear.
  if (!keep && !tabAlive && !alreadyCleared) {
    sessionStorage.setItem(CLEARED_KEY, "1");
    try { await supabase.auth.signOut(); } catch { /* noop */ }
  }
  sessionStorage.setItem(ALIVE_KEY, "1");
}
