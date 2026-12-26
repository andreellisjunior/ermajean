import { mealKey, clean, type Kitchen } from "./sync";
import { recipes } from "./examples";
export const empty: Kitchen = {
  book: recipes,
  selected: recipes[0].id,
  plan: [],
  checked: [],
};
export type Meal = Kitchen["book"][number];
export type Snapshot = { base: Kitchen; state: Kitchen; dirty: boolean };
export const fresh: Snapshot = { base: empty, state: empty, dirty: false };
export function combine(
  base: Kitchen,
  local: Kitchen,
  remote: Kitchen,
  resolve?: "device" | "cloud",
) {
  const dates = new Set(
    [...base.plan, ...local.plan, ...remote.plan].map(mealKey),
  );
  const get = (v: Kitchen, d: string) => v.plan.find((m) => mealKey(m) === d);
  const equal = (a: ReturnType<typeof get>, b: ReturnType<typeof get>) =>
    a?.id === b?.id &&
    a?.batch?.packed === b?.batch?.packed &&
    a?.batch?.portions === b?.batch?.portions &&
    a?.batch?.lunch === b?.batch?.lunch &&
    a?.batch?.actual === b?.batch?.actual;
  const plan = [...dates].sort().flatMap((d) => {
    const before = get(base, d),
      ours = get(local, d),
      theirs = get(remote, d);
    if (equal(before, ours)) return theirs ? [theirs] : [];
    if (!equal(before, theirs) && !equal(ours, theirs)) {
      if (!resolve) throw Error("Conflict on " + d);
      if (resolve === "cloud") return theirs ? [theirs] : [];
    }
    return ours ? [ours] : [];
  });
  const checks = new Set(remote.checked);
  base.checked
    .filter((k) => !local.checked.includes(k))
    .forEach((k) => checks.delete(k));
  local.checked
    .filter((k) => !base.checked.includes(k))
    .forEach((k) => checks.add(k));
  return clean({
    plan,
    checked: [...checks],
    book: [
      ...local.book.filter((r) => !remote.book.some((v) => v.id === r.id)),
      ...remote.book,
    ],
    selected: local.selected,
  });
}
