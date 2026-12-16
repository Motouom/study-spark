import { expect, it } from "vitest";
import { detectRegion } from "./region";
it.each([
  [3.8667, 11.5167, "Centre"],
  [4.0511, 9.7679, "Littoral"],
  [4.155, 9.24, "Southwest"],
  [5.96, 10.16, "Northwest"],
  [5.48, 10.42, "West"],
  [9.3, 13.4, "North"],
  [10.59, 14.32, "Far North"],
  [7.32, 13.58, "Adamawa"],
  [4.58, 13.68, "East"],
  [2.91, 11.15, "South"],
  [0, 0, null],
] as const)("matches %s %s to %s", (lat, lng, region) =>
  expect(detectRegion(lat, lng, 30)).toBe(region),
);
it("keeps uncertain fixes manual", () => expect(detectRegion(3.86, 11.51, 300000)).toBeNull());
