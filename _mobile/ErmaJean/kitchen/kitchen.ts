type Recipe = {
  id: string;
  servings: string;
  recipe_name: string;
  ingredients: string;
};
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
    !m?.[2] ||
    !m[3] ||
    (m[1] && !m[2].includes("/")) ||
    /^(?:to\s+\d|[-–—]|\d)/i.test(m[3])
  )
    return;
  const [n, d = "1"] = m[2].split("/");
  const qty = Number(m[1] || 0) + Number(n) / Number(d);
  if (!Number.isFinite(qty) || qty <= 0 || qty > 100000) return;
  const words = m[3].toLowerCase().split(/\s+/);
  const first = words[0];
  if (!first) return;
  const unit = Object.hasOwn(units, first) ? (units[first] ?? first) : first;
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
  } catch {
    /* Plain text ingredients are also supported. */
  }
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
    .filter(
      (r) => !r.text.endsWith(":") && !/^Leftover on hand:/i.test(r.text),
    );
}
export function balance(b: Batch) {
  return (b.actual ?? b.packed) - b.packed;
}

// Match only compatible quantities. Keep the originals so users can check the math.
export function pantryGroups(rows: Purchase[], pantry: string) {
  const stock = new Map<string, number>();
  for (const line of pantry.split(/\n/)) {
    const p = parse(line);
    if (p) stock.set(p.label, (stock.get(p.label) ?? 0) + p.amount);
  }
  return groupGroceries(rows).map((g) => {
    const p = parse(g.text);
    const held = p ? (stock.get(p.label) ?? 0) : 0;
    if (!p || !held) return { ...g, covered: false, original: "" };
    const left = p.amount - held;
    return {
      ...g,
      original: g.text,
      covered: left <= 0,
      text:
        left <= 0
          ? g.text
          : amount(left) +
            " " +
            (left > 1
              ? p.label.replace(
                  /^(cup|can|clove|egg|onion|lemon|carrot)\b/,
                  "$1s",
                )
              : p.label),
    };
  });
}
export function aisle(text: string) {
  if (/\b(frozen|ice cream)\b/i.test(text)) return "Frozen";
  if (
    /\b(cans?|dried|stock|broth|sauce|powder|oil|flour|vinegar)\b/i.test(text)
  )
    return "Pantry";
  if (/\b(eggs?|milk|cheese|butter|yogurt|cream|cheddar)\b/i.test(text))
    return "Dairy & eggs";
  if (/\b(chicken|beef|pork|salmon|shrimp|turkey|fish)\b/i.test(text))
    return "Meat & seafood";
  if (
    /\b(spinach|carrots?|onions?|garlic|lemons?|limes?|tomato(?:es)?|avocados?|potato(?:es)?|broccoli|mushrooms?|peppers?|cilantro|basil|apples?|bananas?)\b/i.test(
      text,
    )
  )
    return "Produce";
  return "Pantry";
}

// Preserve line order and the original ingredient names when changing yield.
export function scaledLines(recipe: Recipe, count: number) {
  const factor = count / parseInt(recipe.servings);
  return linesOf(recipe.ingredients).map((line) => {
    if (factor === 1 || line.endsWith(":")) return line;
    return groupGroceries([
      { key: line, text: line, recipe: recipe.recipe_name, factor },
    ])[0].text;
  });
}
