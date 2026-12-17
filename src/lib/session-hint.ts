// Match Supabase's default per-project key without reading or parsing a token.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = url ? `sb-${new URL(url).hostname.split(".")[0]}-auth-token` : "";

export function hasSavedSession() {
  try {
    return Boolean(key && key in localStorage);
  } catch {
    return false;
  }
}

// Runs before the server-rendered guest content can paint. The class only
// affects the pending state, so an invalid session still releases the page.
export const sessionHintScript = key
  ? `try { if (${JSON.stringify(key)} in localStorage) document.documentElement.classList.add("session-hint") } catch {}`
  : "";
