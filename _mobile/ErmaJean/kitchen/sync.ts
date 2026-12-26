import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { purchases } from "./kitchen";
import { recipeSchema } from "./security/recipe-validation";
import { recipes } from "./examples";
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const batch = z.object({
  portions: z.int().min(1).max(100),
  packed: z.int().min(1).max(100),
  actual: z.int().min(0).max(200).nullable(),
  lunch: z.iso.date(),
});
const data = z.object({
  book: z.array(recipeSchema.extend({ id })),
  plan: z.array(
    z.object({
      id,
      date: z.iso.date(),
      slot: z.enum(["breakfast", "lunch", "dinner"]).optional(),
      batch: batch.optional(),
    }),
  ),
  checked: z.array(z.string().min(1).max(300)),
});
const remote = data.extend({
  owner: z.uuid(),
  revision: z.int().nonnegative(),
});
export type Kitchen = z.infer<typeof data> & { selected: string };
export type Dish = Kitchen["plan"][number];
export const guestKey = "ej-trial-v1";
export function mealKey(m: Dish) {
  return m.slot && m.slot !== "dinner" ? m.date + ":" + m.slot : m.date;
}
export function clean(state: Kitchen) {
  const ids = new Map(state.book.map((r) => [r.id, r]));
  if (
    !ids.size ||
    ids.size !== state.book.length ||
    new Set(state.plan.map(mealKey)).size !== state.plan.length
  )
    throw Error("Invalid kitchen");
  const keys = new Set(
    state.plan.flatMap((m) => {
      const r = ids.get(m.id);
      if (!r || (m.batch && m.batch.lunch <= m.date))
        throw Error("Check your plan dates and recipes.");
      return purchases(r, mealKey(m), m.batch).map((p) => p.key);
    }),
  );
  return {
    ...state,
    selected: ids.has(state.selected) ? state.selected : state.book[0]!.id,
    checked: [...new Set(state.checked.filter((k) => keys.has(k)))],
  };
}
export function readGuest(raw: string) {
  return clean(data.extend({ selected: id }).parse(JSON.parse(raw)));
}
export function unpack(payload: unknown, owner: string, selected = "") {
  const { owner: user, revision, book, plan, checked } = remote.parse(payload);
  if (owner !== user) throw Error("Account changed");
  const savedIds = new Set(book.map((r) => r.id));
  const combined = [...book, ...recipes.filter((r) => !savedIds.has(r.id))];
  return {
    revision,
    savedIds,
    state: clean({ book: combined, selected, plan, checked }),
  };
}
export function changes(next: Kitchen, savedIds: Set<string>) {
  const s = clean(next);
  return {
    additions: s.book.filter(
      (r) =>
        !savedIds.has(r.id) &&
        (!r.id.startsWith("demo-") || s.plan.some((m) => m.id === r.id)),
    ),
    dinners: s.plan,
    checks: s.checked,
  };
}
export async function loadKitchen(
  db: SupabaseClient,
  owner: string,
  selected: string,
) {
  const result = await db.rpc("read_meals");
  const legacy = result.error?.code === "PGRST202";
  const { data, error } = legacy ? await db.rpc("read_kitchen") : result;
  if (error) throw error;
  return { ...unpack(data, owner, selected), legacy };
}
