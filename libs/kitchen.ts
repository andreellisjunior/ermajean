import type { Recipe } from "@/types";
export type Batch = {
  portions: number;
  packed: number;
  actual: number | null;
  lunch: string;
};
export type Purchase = {
  key: string;
  text: string;
  recipe: string;
  factor?: number;
};
export type Group = { text: string; sources: Purchase[] };
const units: Record<string, string> = {
  cups: "cup",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  tbsps: "tbsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tsps: "tsp",
  grams: "g",
  gram: "g",
  kilogram: "kg",
  kilograms: "kg",
  milliliters: "ml",
  milliliter: "ml",
  ounce: "oz",
  ounces: "oz",
  pound: "lb",
  pounds: "lb",
  lbs: "lb",
  cans: "can",
  cloves: "clove",
  eggs: "egg",
  onions: "onion",
  lemons: "lemon",
  carrots: "carrot",
};
const vulgar: Record<string, string> = {
  "½": "1/2",
  "¼": "1/4",
  "¾": "3/4",
  "⅓": "1/3",
  "⅔": "2/3",
  "⅛": "1/8",
  "⅜": "3/8",
  "⅝": "5/8",
  "⅞": "7/8",
};
function parse(line: string) {
  const value = line
    .trim()
    .replace(/^[-*•]\s+/, "")
    .replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g, (c) => " " + vulgar[c])
    .trim();
  const m = value.match(/^(?:(\d+)\s+)?(\d+\/\d+|\d+(?:\.\d+)?)\s+(.+)$/);
  if (
    !m ||
    (m[1] && !m[2].includes("/")) ||
    /^(?:to\s+\d|[-–—]|\d)/i.test(m[3])
  )
    return;
  const [n, d = "1"] = m[2].split("/");
  const qty = Number(m[1] || 0) + Number(n) / Number(d);
  if (!Number.isFinite(qty) || qty <= 0 || qty > 100000) return;
  const words = m[3].toLowerCase().split(/\s+/);
  const unit = units[words[0]] || words[0];
  let label = [unit, ...words.slice(1)].join(" ");
  let scale = 1;
  if (words.length > 1 && ["kg", "g", "ml", "l"].includes(unit)) {
    scale = unit === "kg" || unit === "l" ? 1000 : 1;
    label = [
      unit === "kg" ? "g" : unit === "l" ? "ml" : unit,
      ...words.slice(1),
    ].join(" ");
  }
  return { label, amount: scale * qty };
}
function amount(q: number) {
  const whole = Math.floor(q),
    frac = q - whole;
  if (!frac) return String(whole);
  for (const d of [2, 3, 4, 6, 8, 12, 16]) {
    const n = Math.round(frac * d);
    if (n > 0 && n < d && Math.abs(frac * d - n) < 1e-7)
      return (whole ? whole + " " : "") + n + "/" + d;
  }
  return String(Number(q.toPrecision(4)));
}
export function groupGroceries(rows: Purchase[]): Group[] {
  const groups = new Map<
    string,
    { qty: number; label: string; sources: Purchase[] }
  >();
  for (const row of rows) {
    const p = parse(row.text),
      factor = row.factor ?? 1;
    const key = p ? "item:" + p.label : "original:" + row.key;
    const group = groups.get(key) || {
      qty: 0,
      label: p?.label || row.text,
      sources: [] as Purchase[],
    };
    group.sources.push(row);
    if (p) group.qty += p.amount * factor;
    else if (factor !== 1) group.label += " · adjust ×" + amount(factor);
    groups.set(key, group);
  }
  return [...groups.values()].map((g) => {
    const label =
      g.qty > 1
        ? g.label.replace(/^(cup|can|clove|egg|onion|lemon|carrot)\b/, "$1s")
        : g.label;
    return {
      sources: g.sources,
      text: g.qty ? amount(g.qty) + " " + label : g.label,
    };
  });
}
export function linesOf(value: string): string[] {
  try {
    const v = JSON.parse(value);
    if (Array.isArray(v)) return v.map(String).filter(Boolean);
  } catch {}
  return (value || "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}
export function purchases(
  recipe: Recipe,
  id: string,
  batch?: Batch,
): Purchase[] {
  const target = batch ? batch.portions + batch.packed : null;
  const serves = parseInt(recipe.servings) || 1;
  return linesOf(recipe.ingredients)
    .map((line, i) => ({
      key:
        `meal:${id}:recipe:${recipe.id}:v:${(recipe as Recipe & { content_version?: number }).content_version ?? 1}:ingredient:${i}` +
        (target && target !== serves ? `:yield:${target}` : ""),
      text: line,
      recipe: recipe.recipe_name,
      factor: target ? target / serves : 1,
    }))
    .filter((r) => !r.text.endsWith(":"));
}
export function balance(b: Batch) {
  return (b.actual ?? b.packed) - b.packed;
}
