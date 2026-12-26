import { recipeSchema } from "./security/recipe-validation";
export const blankRecipe = {
  recipe_name: "",
  servings: "4",
  ingredients: "",
  instructions: "",
  description: "",
  prep_time: "Unknown",
  cook_time: "Unknown",
  total_time: "Unknown",
  course: "Dinner",
  difficulty_level: "Unspecified",
};
export type Draft = typeof blankRecipe;
function decode(s: string) {
  return s
    .replace(
      /&(?:amp|quot|apos|lt|gt|nbsp|#39|#x27);/gi,
      (v) =>
        ({
          "&amp;": "&",
          "&quot;": '"',
          "&lt;": "<",
          "&gt;": ">",
          "&nbsp;": " ",
        })[v.toLowerCase()] || "'",
    )
    .trim();
}
function instructions(value: unknown, depth = 0): string[] {
  if (depth > 12) return [];
  if (typeof value === "string") return [decode(value)];
  if (Array.isArray(value))
    return value.flatMap((x) => instructions(x, depth + 1));
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return instructions(
      o["itemListElement"] || o["text"] || o["name"],
      depth + 1,
    );
  }
  return [];
}
export function sourcePhoto(value: unknown, depth = 0): string | undefined {
  if (depth > 5) return;
  if (Array.isArray(value))
    return value
      .slice(0, 8)
      .map((item) => sourcePhoto(item, depth + 1))
      .find(Boolean);
  if (value && typeof value === "object")
    return sourcePhoto((value as { url?: unknown }).url, depth + 1);
  if (typeof value !== "string" || value.length > 2048) return;
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      /\.(com|org|net|co|uk|io|ca|au)$/i.test(url.hostname)
    )
      return url.href;
  } catch {
    return;
  }
  return undefined;
}
function structured(
  v: unknown,
  depth = 0,
): (Draft & { sourceImage?: string | undefined }) | undefined {
  if (!v || typeof v !== "object" || depth > 12) return;
  const o = v as Record<string, unknown>;
  if (
    [o["@type"]].flat().includes("Recipe") ||
    Array.isArray(o["recipeIngredient"])
  ) {
    const count = String(o["recipeYield"] || "").match(/\d+/)?.[0] || "";
    const mins = String(o["totalTime"] || "").match(
      /^PT(?:(\d+)H)?(?:(\d+)M)?$/,
    );
    const time = mins ? Number(mins[1] || 0) * 60 + Number(mins[2] || 0) : 0;
    return {
      ...blankRecipe,
      sourceImage: sourcePhoto(o["image"]),
      recipe_name: decode(String(o["name"] || "")),
      servings: count,
      ingredients: instructions(o["recipeIngredient"]).join("\n"),
      instructions: instructions(o["recipeInstructions"]).join("\n"),
      total_time: time ? time + " min" : "Unknown",
    };
  }
  for (const child of Object.values(o)) {
    const item = structured(child, depth + 1);
    if (item) return item;
  }
  return undefined;
}
export function importRecipe(raw: string) {
  if (raw.length > 2500000)
    throw Error("Choose a smaller recipe file (2.5 MB maximum).");
  const s = raw.trim();
  if (!s) throw Error("Paste a recipe or choose a file.");
  if (/^https?:\/\/\S+$/.test(s))
    throw Error("Paste the recipe text or upload the saved recipe page.");
  if (/^[{[<]/.test(s)) {
    const chunks = s.startsWith("<")
      ? Array.from(
          s.matchAll(
            /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi,
          ),
          (m) => m[1] ?? "",
        )
      : [s];
    for (const chunk of chunks) {
      try {
        const draft = structured(JSON.parse(chunk));
        if (draft) return draft;
      } catch {
        /* A page may contain unrelated invalid JSON blocks. */
      }
    }
    throw Error(
      "No structured recipe found. Copy the ingredients and directions into the form instead.",
    );
  }
  const rows = s
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
  const start = rows.findIndex((v) => /^ingredients?\s*:?$/i.test(v));
  const steps = rows.findIndex((v) =>
    /^(?:directions|instructions|steps|method|preparation|how to make it)\s*:?$/i.test(
      v,
    ),
  );
  const yieldLine = /^(?:serves|yield|servings)\s*:?\s*(\d+)/i;
  const servings =
    rows.find((v) => yieldLine.test(v))?.match(yieldLine)?.[1] || "";
  return {
    ...blankRecipe,
    recipe_name: start === 0 ? "" : (rows[0] ?? ""),
    servings,
    ingredients: rows
      .slice(start >= 0 ? start + 1 : 1, steps < 0 ? undefined : steps)
      .filter((v) => !yieldLine.test(v))
      .join("\n"),
    instructions: steps < 0 ? "" : rows.slice(steps + 1).join("\n"),
  };
}
export function reviewed(d: Draft) {
  const { sourceImage, ...fields } = d as Draft & { sourceImage?: string };
  const r = recipeSchema.safeParse(fields);
  if (!r.success)
    throw Error(
      "Check the name, a serving count from 1 to 100, ingredients and steps. Shorten any long entries.",
    );
  return r.data;
}
