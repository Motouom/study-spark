import { afterEach, expect, it, vi } from "vitest";
import { useBrowserLocation } from "./use-browser-location";

vi.mock("react", () => ({
  useState: (initial: unknown) => [initial, vi.fn()],
  useCallback: (fn: unknown) => fn,
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup(...args: Parameters<Geolocation["getCurrentPosition"]>) {
  args[0]({ coords: { latitude: 4.155, longitude: 9.24, accuracy: 20 } } as GeolocationPosition);
}
it("returns the matching form value after permission is granted", async () => {
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: setup } });
  const { verifyLocation } = useBrowserLocation();
  expect(await verifyLocation()).toMatchObject({
    region: "Southwest",
    latitude: 4.155,
    longitude: 9.24,
  });
});
it.each([1, 2, 3])("rejects geolocation error %i without returning a region", async (code) => {
  vi.stubGlobal("navigator", {
    geolocation: {
      getCurrentPosition: (_: unknown, fail: (error: { code: number }) => void) => fail({ code }),
    },
  });
  const { verifyLocation } = useBrowserLocation();
  await expect(verifyLocation()).rejects.toThrow(code === 1 ? /denied/ : /could not be verified/);
});
it("handles missing location support", async () => {
  vi.stubGlobal("navigator", {});
  const { verifyLocation } = useBrowserLocation();
  await expect(verifyLocation()).rejects.toThrow(/does not support/);
});
