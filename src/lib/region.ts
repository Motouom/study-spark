import boundaries from "./cm-regions.json";
import { CAMEROON_REGIONS } from "./study-reference-data";

// geoBoundaries CMR ADM1, see docs/region-source.md. GeoJSON uses longitude first.
function inside(ring: number[][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
function regionAt(lat: number, lng: number) {
  const matches = CAMEROON_REGIONS.filter((name) => {
    const [outer, ...holes] = boundaries[name];
    return inside(outer, lng, lat) && !holes.some((h) => inside(h, lng, lat));
  });
  return matches.length === 1 ? matches[0] : null;
}
export function detectRegion(latitude: number, longitude: number, accuracy = 0) {
  if (![latitude, longitude, accuracy].every(Number.isFinite) || accuracy < 0) return null;
  const region = regionAt(latitude, longitude);
  if (!region) return null;
  // Avoid auto-selecting when the reported GPS uncertainty spans different regions.
  const dy = accuracy / 110574,
    dx = accuracy / (111320 * Math.cos((latitude * Math.PI) / 180));
  for (let i = 0; i < 8 && accuracy > 0; i++) {
    const angle = (i * Math.PI) / 4;
    if (regionAt(latitude + dy * Math.sin(angle), longitude + dx * Math.cos(angle)) !== region)
      return null;
  }
  return region;
}
