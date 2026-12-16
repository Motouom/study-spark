import { it, expect, vi } from "vitest";
import { pendingRead } from "./pending-read";
it("joins simultaneous reads for one key only, then obtains fresh data", async () => {
  const load = pendingRead<number>();
  const read = vi.fn(async () => 7);
  const a = load("a", read);
  expect(load("a", read)).toBe(a);
  expect(load("b", read)).not.toBe(a);
  expect(await a).toBe(7);
  expect(read).toHaveBeenCalledTimes(2);
  expect(await load("a", async () => 9)).toBe(9);
});
it("forgets failures", async () => {
  const load = pendingRead<string>();
  await expect(
    load("a", async () => {
      throw new Error("offline");
    }),
  ).rejects.toThrow("offline");
  expect(await load("a", async () => "ok")).toBe("ok");
});
