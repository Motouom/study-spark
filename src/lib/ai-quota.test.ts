import { afterEach, expect, it, vi } from "vitest";
import { askAI } from "./ai-providers";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("./server-supabase", () => ({ getServiceSupabase: () => ({ rpc }) }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rpc.mockReset();
});
it.each(["month", "day", null])("blocks upstream requests on quota %s", async (data) => {
  vi.stubEnv("GEMINI_API_KEY", "fixture");
  vi.stubEnv("AI_MONTHLY_REQUEST_CAP", "100");
  rpc.mockResolvedValue({ data, error: data ? null : { message: "offline" } });
  const http = vi.fn();
  vi.stubGlobal("fetch", http);
  await expect(askAI({ system: "fixture", prompt: "fixture", brief: true })).rejects.toMatchObject({
    kind: "quota_exhausted",
  });
  expect(rpc).toHaveBeenCalledWith(
    "reserve_ai_attempt",
    expect.objectContaining({ p_provider: "gemini", p_monthly: 100 }),
  );
  expect(http).not.toHaveBeenCalled();
});
