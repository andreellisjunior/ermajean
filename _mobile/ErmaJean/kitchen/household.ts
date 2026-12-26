import { z } from "zod";
import { addDays, format, parseISO } from "date-fns";
import type { Kitchen } from "./sync";
const text = z.string().max(1000);
export const settings = z.object({
  people: z.number().int().min(1).max(100),
  allergies: text,
  diet: text,
  budget: text,
  skill: text,
  pantry: text,
  favorites: z.array(z.string()),
  tags: z.record(z.string(), text),
  used: z.array(z.string()),
  photos: z.record(z.string(), z.string().max(2048)),
  auto: z.boolean(),
  nutrition: z.boolean().optional(),
  proteinGoal: z.number().int().positive().optional(),
  extras: z
    .array(z.object({ id: z.string(), text: text, done: z.boolean() }))
    .optional(),
  generated: z.array(z.string()).optional(),
});
export type Household = z.infer<typeof settings>;
export const defaults: Household = {
  people: 4,
  allergies: "",
  diet: "",
  budget: "",
  skill: "Everyday",
  pantry: "",
  favorites: [],
  tags: {},
  used: [],
  photos: {},
  auto: true,
};
export const modes = [
  "What sounds good?",
  "Use what I have",
  "Use my leftovers",
  "Surprise me",
  "Plan my week",
] as const;
export type Mode = (typeof modes)[number];
export function briefFor(
  h: Household,
  mode: Mode,
  notes: string,
  remaining: string,
) {
  return JSON.stringify({
    mode,
    servings: h.people,
    avoid: h.allergies,
    diet: h.diet,
    budget: h.budget,
    skill: h.skill,
    pantry: h.pantry,
    request: notes,
    ...(mode === "Use my leftovers" ? { leftovers: remaining } : {}),
    ...(mode === "Surprise me"
      ? { inspiration: Math.random().toString(36).slice(2, 8) }
      : {}),
  });
}
export function datesFrom(start: string) {
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays(parseISO(start), i), "yyyy-MM-dd"),
  );
}
export function leftovers(state: Kitchen, today: string) {
  return state.plan.flatMap((m) => {
    const n = m.batch?.actual;
    if (!n || m.date > today) return [];
    const dish = state.book.find((d) => d.id === m.id)!;
    return [
      {
        key: m.id + ":" + m.date,
        label: n + " portions of " + dish.recipe_name + " · " + m.date,
        ingredients: dish.ingredients,
      },
    ];
  });
}
export function findRecipes(
  book: Kitchen["book"],
  h: Household,
  query: string,
  stars: boolean,
) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return book.filter(
    (r) =>
      (!stars || h.favorites.includes(r.id)) &&
      terms.every((t) =>
        [r.recipe_name, r.ingredients, r.course, h.tags[r.id]]
          .join(" ")
          .toLowerCase()
          .includes(t),
      ),
  );
}
export function suggestedWeek(book: Kitchen["book"], h: Household) {
  const blocked = h.allergies
    .toLowerCase()
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  book = book.filter(
    (r) =>
      !blocked.some((a) =>
        (r.ingredients + " " + r.recipe_name).toLowerCase().includes(a),
      ),
  );
  const words = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .match(/[a-z]{4,}/g)
        ?.filter(
          (w) =>
            ![
              "cups",
              "tbsp",
              "teaspoon",
              "tablespoon",
              "chopped",
              "diced",
              "fresh",
              "salt",
            ].includes(w),
        ),
    );
  const pantry = words(h.pantry);
  const used: string[] = [];
  const shared = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const score = (r: Kitchen["book"][number]) =>
      [...words(r.ingredients)].reduce(
        (n, w) => n + (pantry.has(w) ? 3 : 0) + (shared.has(w) ? 1 : 0),
        h.favorites.includes(r.id) ? 2 : 0,
      ) -
      1000 * used.filter((v) => v === r.id).length -
      (r.id === used.at(-1) ? 500 : 0);
    const best = [...book].sort((a, b) => score(b) - score(a))[0];
    if (!best) break;
    used.push(best.id);
    words(best.ingredients).forEach((w) => shared.add(w));
  }
  return used;
}
