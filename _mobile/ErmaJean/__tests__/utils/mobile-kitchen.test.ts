import { stepFoods } from "../../kitchen/ingredients";
import { empty, combine } from "../../kitchen/offline";
import { changes, readGuest, unpack, clean } from "../../kitchen/sync";
import {
  purchases,
  pantryGroups,
  balance,
  scaledLines,
} from "../../kitchen/kitchen";
import { reviewed, importRecipe } from "../../kitchen/recipe-import";
import {
  defaults,
  suggestedWeek,
  leftovers,
  settings,
} from "../../kitchen/household";
const [chicken, pasta, bowl] = empty.book;
const date = "2026-12-26",
  lunch = "2026-12-27";
const day = { date, id: chicken.id },
  base = { ...empty, plan: [day] };
const batch = { portions: 4, packed: 4, actual: 3, lunch };
it("restores a device kitchen with offline checks", () => {
  const checked = [purchases(chicken, date)[0].key];
  const cached = readGuest(JSON.stringify({ ...base, checked }));
  expect(
    combine(base, cached, {
      ...base,
      plan: [day, { date: lunch, id: bowl.id }],
    }),
  ).toMatchObject({ checked, plan: [day, { date: lunch, id: bowl.id }] });
});
it("drops stale shopping keys after a swap", () => {
  const local = { ...base, checked: [purchases(chicken, date)[0].key] };
  expect(
    combine(base, local, { ...base, plan: [{ date, id: pasta.id }] }).checked,
  ).toEqual([]);
});
it("does not silently overwrite dinner conflicts", () => {
  const ours = { ...base, plan: [{ date, id: pasta.id }] },
    theirs = { ...base, plan: [{ date, id: bowl.id }] };
  expect(() => combine(base, ours, theirs)).toThrow(/Conflict/);
  expect(combine(base, ours, theirs, "cloud").plan).toEqual(theirs.plan);
  expect(combine(base, ours, theirs, "device").plan).toEqual(ours.plan);
});
it("expects an exact owner", () => {
  expect(() =>
    unpack(
      { ...base, owner: "86698baa-fdfb-4cdd-bd96-d95bcfc191d7", revision: 1 },
      "other",
    ),
  ).toThrow(/Account changed/);
});
it("only sends new recipes or planned examples", () => {
  expect(changes(base, new Set()).additions).toEqual([chicken]);
  expect(changes(base, new Set([chicken.id])).additions).toEqual([]);
});
it("scales the batch, subtracts pantry and reports a short lunch", () => {
  const plan = [{ ...day, batch }];
  expect(balance(batch)).toBe(-1);
  expect(leftovers({ ...base, plan }, date)[0].label).toContain("3 portions");
  expect(
    pantryGroups(purchases(chicken, date, batch), "1 cup white rice").map(
      (g) => g.text,
    ),
  ).toContain("1 cup white rice");
  expect(() =>
    clean({ ...base, plan: [{ ...day, batch: { ...batch, lunch: date } }] }),
  ).toThrow();
});
it("excludes named allergens from keeper suggestions", () => {
  const ids = suggestedWeek(base.book, { ...defaults, allergies: "chicken" });
  expect(ids).toHaveLength(7);
  expect(ids).not.toContain(chicken.id);
  expect(ids).not.toContain(pasta.id);
});
it("reviews pasted recipes and rejects incomplete cards", () => {
  const result = importRecipe(
    "Toast\nServes 2\nIngredients\n2 slices bread\nDirections\nToast bread.",
  );
  expect(reviewed(result).recipe_name).toBe("Toast");
  expect(() => reviewed({ ...result, instructions: "" })).toThrow();
});
it("scales a recipe for cooking without changing the original", () => {
  const ingredients = chicken.ingredients;
  expect(scaledLines(chicken, 5)).toContain("1 1/4 cups white rice");
  expect(scaledLines(chicken, 4)).toEqual(ingredients.split("\n"));
  expect(chicken.ingredients).toBe(ingredients);
});
it("keeps unmeasured items visible and preserves section titles", () => {
  const lines = scaledLines(
    { ...chicken, ingredients: "Sauce:\nSalt to taste\n1/2 cup milk" },
    8,
  );
  expect(lines).toEqual(["Sauce:", "Salt to taste · adjust ×2", "1 cup milk"]);
});
it("loads both older kitchens and the new private preferences", () => {
  expect(settings.parse(defaults)).toEqual(defaults);
  const current = {
    ...defaults,
    extras: [{ id: "test", text: "Tea", done: true }],
    nutrition: false,
    proteinGoal: 80,
    generated: ["sample"],
  };
  expect(settings.parse(JSON.parse(JSON.stringify(current)))).toEqual(current);
});

it("matches step illustrations to the actual ingredients", () => {
  const lines = chicken.ingredients.split("\n");
  expect(stepFoods(lines, "Brown the chicken in oil.")).toEqual([
    "Chicken",
    "Oil",
  ]);
  expect(
    stepFoods(lines, "Add the onion and rice. Stir in the stock."),
  ).toEqual(["Rice", "Stock", "Onion"]);
  expect(
    stepFoods(["1 eggplant", "1 cup chicken stock"], "Add egg and chicken"),
  ).toEqual([]);
  expect(stepFoods(lines, "Cover and cook.")).toEqual([]);
});

it("merges daytime meals without replacing the dinner on either device", () => {
  const next = combine(
    base,
    { ...base, plan: [day, { ...day, slot: "breakfast" }] },
    { ...base, plan: [day, { ...day, slot: "lunch" }] },
  );
  expect(next.plan).toHaveLength(3);
  expect(next.plan).toContainEqual(day);
});
