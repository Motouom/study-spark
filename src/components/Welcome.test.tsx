import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import { Welcome } from "./Welcome";

const state = vi.hoisted(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://session-test.supabase.co");
  return { loaded: false, signedIn: false, hydrated: false };
});
vi.mock("@/hooks/use-supabase-user", () => ({
  useSupabaseUser: () => ({
    loaded: state.loaded,
    user: state.signedIn ? { id: "learner" } : null,
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => state.hydrated,
  Link: () => null,
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) =>
    (replace ? "replace" : "push") + to,
}));

afterAll(() => {
  vi.unstubAllEnvs();
});

afterEach(() => {
  state.loaded = state.hydrated = state.signedIn = false;
  vi.unstubAllGlobals();
});

describe.each([false, true])("Welcome (French: %s)", (fr) => {
  const render = () =>
    renderToStaticMarkup(
      <I18nProvider>
        <Welcome fr={fr} />
      </I18nProvider>,
    );

  it("keeps guest practice in the public HTML before hydration", () => {
    const html = render();
    expect(html).toContain('id="practice"');
    expect(html).toContain("sb-session-test-auth-token");
    expect(html).not.toContain("replace/dashboard");
  });

  it("replaces the landing page for a restored session", () => {
    state.hydrated = state.loaded = state.signedIn = true;
    const html = render();
    expect(html).toContain("replace/dashboard");
    expect(html).not.toContain('id="practice"');
  });

  it("waits for auth with a saved key, then releases the page for an expired session", () => {
    state.hydrated = true;
    vi.stubGlobal("localStorage", { "sb-session-test-auth-token": "stale" });
    const pending = render();
    expect(pending).toContain('role="status"');
    expect(pending).not.toContain('id="practice"');
    expect(pending).not.toContain("replace/dashboard");
    state.loaded = true;
    expect(render()).toContain('id="practice"');
  });
});
