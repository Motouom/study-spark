import { track } from "./analytics";
type Action = "dashboard" | "reader" | "search" | "tutor" | "verify" | "initiate";
const seen = new Set<Action>();
export function startWait(action: Action) {
  const start = performance.now();
  let recorded = false;
  return () => {
    if (recorded || typeof window === "undefined" || typeof requestAnimationFrame !== "function")
      return;
    recorded = true;
    requestAnimationFrame(() => {
      const network = (navigator as Navigator & { connection?: { effectiveType?: string } })
        .connection?.effectiveType;
      track({
        name: ("wait_" + action) as `wait_${Action}`,
        props: {
          ms: Math.round(performance.now() - start),
          mobile: window.innerWidth < 768,
          repeat: seen.has(action),
          network: network ?? "unknown",
        },
      });
      seen.add(action);
    });
  };
}
