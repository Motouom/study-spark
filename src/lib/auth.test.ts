import { afterEach, expect, it, vi } from "vitest";
import { signInWithGoogle } from "./auth";

const oauth = vi.hoisted(() => vi.fn());
vi.mock("./supabase", () => ({ supabase: { auth: { signInWithOAuth: oauth } } }));
vi.mock("@/hooks/use-study-profile", () => ({ clearStudySparkLocalData: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
  oauth.mockReset();
});

it("redirects to the app callback without forcing consent or offline access", async () => {
  vi.stubGlobal("window", { location: { origin: "https://studysparkedu.com" } });
  oauth.mockResolvedValue({ error: null });
  await signInWithGoogle();
  expect(oauth).toHaveBeenCalledWith({
    provider: "google",
    options: {
      redirectTo: "https://studysparkedu.com/auth/callback",
      queryParams: { prompt: "select_account" },
    },
  });
});

it("propagates OAuth failures to the sign-in form", async () => {
  vi.stubGlobal("window", { location: { origin: "https://studysparkedu.com" } });
  oauth.mockResolvedValue({ error: new Error("Provider unavailable") });
  await expect(signInWithGoogle()).rejects.toThrow("Provider unavailable");
});
