import { describe, expect, it } from "vitest";
import { MOBILE_NAV, NAV } from "./app-nav";
import { en, fr } from "./i18n";

describe("learner navigation", () => {
  it("lists GCE once directly after Papers for both languages", () => {
    const gce = NAV.filter((item) => item.to === "/gce-library");
    expect(gce).toHaveLength(1);
    expect(NAV[NAV.findIndex((item) => item.to === "/library") + 1]).toBe(gce[0]);
    expect(en[gce[0].labelKey]).toBe("GCE");
    expect(fr[gce[0].labelKey]).toBe("GCE");
  });

  it("keeps the existing bottom shortcuts on mobile", () => {
    expect(MOBILE_NAV.map((item) => item.to)).toEqual([
      "/dashboard",
      "/library",
      "/learning-path",
      "/courses",
    ]);
  });
});
