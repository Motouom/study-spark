// Existing Q numbers are progress keys. Section labels are kept in the body
// and receive consecutive keys in document order, skipping reserved Q numbers.
const numbered =
  /^(\s*)(?:#{1,6}\s*)?(?:[*_]{1,3})?(?:question|q)\.?\s*(\d+)\s*[:.)-]?[*_]{0,3}\s*(.*)$/i;
const exercise =
  /^\s*(?:#{1,6}\s*)?(?:[*_]{1,3})?(?:exercice\s+[A-Z]?\d+(?:\.\d+)?|[GVCW]\d+[.)])/i;
const end = /^#{1,6}\s+(?:corrig[eé]|correction|answer key|bar[eè]me)(?:\s|$)/i;
export function indexQuestions(markdown: string) {
  const lines = markdown.split("\n");
  const stop = lines.findIndex((line) => end.test(line.trim()));
  const limit = stop < 0 ? lines.length : stop;
  const numbers = new Set<number>();
  for (let i = 0; i < limit; i++) {
    const match = lines[i].match(numbered);
    if (match) numbers.add(Number(match[2]));
  }
  let next = 1;
  for (let i = 0; i < limit; i++) {
    const raw = lines[i];
    const match = raw.match(numbered);
    if (match) {
      const [, indent, id, body] = match;
      lines[i] =
        indent + "### Q" + Number(id) + (body.trim() ? "\n" + indent + body.trimStart() : "");
    } else if (exercise.test(raw)) {
      while (numbers.has(next)) next++;
      numbers.add(next);
      lines[i] = "### Q" + next++ + "\n" + raw;
    }
  }
  return { count: numbers.size, markdown: lines.join("\n") };
}
export function countStructuralQuestions(markdown?: string | null) {
  if (!markdown) return 0;
  // Count-only screens do not need to rewrite question headings or rebuild Markdown.
  const numbers = new Set<number>();
  let sections = 0;
  for (const line of markdown.split("\n")) {
    if (end.test(line.trim())) break;
    const match = line.match(numbered);
    if (match) numbers.add(Number(match[2]));
    else if (exercise.test(line)) sections++;
  }
  return numbers.size + sections;
}
export function normalizeQuestionHeadings(markdown: string) {
  return indexQuestions(markdown).markdown;
}
