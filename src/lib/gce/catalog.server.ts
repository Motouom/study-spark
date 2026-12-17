import backups from "./backups.json";
import data from "./catalog.ndjson?raw";
import { levels, pageSize, type GceQuery } from "./search";

type Row = [string, string, number, string, string, string, number, number, string, string];
const normalized = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const levelNames = [
  "Form 5 Form Five Ordinary O Level",
  "Lower Sixth",
  "Upper Sixth",
  "Advanced A Level Sixth",
  "Multiple levels",
  "IGCSE",
  "A Level",
  "Grades 10 11 12",
];
const backupUrls: Record<string, string | undefined> = backups;
const catalog = data
  .trim()
  .split("\n")
  .map((line) => {
    const [sha, title, l, subject, kind, year, pages, bytes, source, url] = JSON.parse(line) as Row;
    const id = sha.slice(0, 10),
      level = levels[l];
    const paper = /(?:\bpaper\s*|\bp\s*|\s)([123])(?:\b|$)/i.exec(title)?.[1];
    const label = normalized(
      [title, subject, kind, source, levelNames[l], year, paper ? "paper" + paper : ""].join(" "),
    );
    return {
      sha,
      label,
      item: {
        id,
        title,
        level,
        subject,
        kind,
        year,
        pages,
        bytes,
        source,
        url,
        backup: backupUrls[id],
      },
    };
  });
const byId = new Map(catalog.map((r) => [r.item.id, r]));
export const getRecord = (id: string) => byId.get(id);
const distinct = (field: "kind" | "year" | "subject") =>
  Array.from(new Set(catalog.map((r) => r.item[field]).filter(Boolean))).sort();
const choices = {
  subjects: distinct("subject"),
  kinds: distinct("kind"),
  years: distinct("year").reverse(),
};
const mainCount = catalog.filter((x) => levels.indexOf(x.item.level) < 5).length;
const yearOf = (s: string) => Number(s.slice(0, 4)) || 0;
const rank = (r: (typeof catalog)[number]) => {
  if (levels.indexOf(r.item.level) >= 5) return 6;
  if (r.item.source === "Cameroon GCE Board") return 0;
  if (r.item.kind === "Revision notes") return 1;
  if (r.item.kind === "Solutions and marking") return 2;
  if (r.item.source === "MINESEC SchoolFAQs") return 3;
  return 4;
};
catalog.sort(
  (a, b) =>
    rank(a) - rank(b) ||
    yearOf(b.item.year) - yearOf(a.item.year) ||
    a.item.title.localeCompare(b.item.title, "en"),
);
export function searchCatalog(query: GceQuery) {
  const words = normalized(query.q ?? "")
    .replace(/\b(?:p|paper)\s*([123])\b/g, "paper$1")
    .split(" ")
    .filter(Boolean);
  const { level, subject, kind, year } = query;
  const filtered = catalog.filter(({ label, item }) => {
    const extra = levels.indexOf(item.level) >= 5;
    if ((level === "supplements" && !extra) || (level === "cameroon" && extra)) return false;
    if (
      level &&
      level !== "supplements" &&
      level !== "cameroon" &&
      item.level !== level &&
      !(item.level === "sixth" && (level === "lower" || level === "upper"))
    )
      return false;
    return (
      (!subject || item.subject === subject) &&
      (!kind || item.kind === kind) &&
      (!year || item.year === year) &&
      words.every((w) => label.includes(w) || w === item.id)
    );
  });
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pageCount, query.page || 1);
  const items = filtered.slice((page - 1) * pageSize, page * pageSize).map((r) => r.item);
  return { items, choices, total, pageCount, page, count: catalog.length, mainCount };
}
