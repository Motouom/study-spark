// Only handle complete, unambiguous requests locally. Never evaluate user code.
export function quickReply(text: string): string | null {
  const q = text
    .trim()
    .toLowerCase()
    .replace(/[!?.]+$/, "")
    .trim();
  if (/^(hi|hello|hey|good morning|good evening)$/.test(q))
    return "Hi! What would you like to study today?";
  if (/^(bonjour|salut|bonsoir)$/.test(q)) return "Bonjour ! Que veux-tu réviser aujourd’hui ?";
  if (/^(thanks|thank you|thanks a lot)$/.test(q)) return "You're welcome!";
  if (/^merci( beaucoup)?$/.test(q)) return "Avec plaisir !";
  if (text.includes("!")) return null;
  const match = q.match(
    /^(?:(?:what is|calculate|compute|calcule|combien font)\s+)?(-?\d{1,7})\s*([+\-*/×÷])\s*(-?\d{1,7})$/,
  );
  if (!match) return null;
  const [, left, op, right] = match;
  const a = Number(left),
    b = Number(right);
  const value = op === "+" ? a + b : op === "-" ? a - b : op === "*" || op === "×" ? a * b : a / b;
  if (!Number.isSafeInteger(value)) return null;
  return `${a} ${op === "*" ? "×" : op} ${b < 0 ? "(" + b + ")" : b} = **${value}**`;
}
export function isBriefQuestion(text: string) {
  return (
    text.length <= 150 &&
    !/[\n]|\b(my|mine|mes|mon|ma|moi|progress|study plan|revision|révision|failed|weaknesses|review|recent|previous|last|studyspark|all|list|detailed|detail|proof|solve|calculate|compare|explain in|plan|prove|derive|step by step|étapes|détail|démontrer|toutes?|explain further|continue|again)\b/i.test(
      text,
    )
  );
}
