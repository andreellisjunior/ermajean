import test from "node:test";
import assert from "node:assert/strict";
import { importRecipe, reviewed, blankRecipe } from "../libs/recipe-import";
import { groupGroceries, purchases, balance } from "../libs/kitchen";
test("paste a recipe for review and require valid counts", () => {
  const d = importRecipe(
    "Rice\nServes 4\nIngredients:\n1 cup rice\nDirections:\nCook",
  );
  assert.equal(reviewed(d).servings, "4");
  assert.equal(d.ingredients, "1 cup rice");
  assert.throws(() => reviewed({ ...d, servings: "0" }));
  assert.throws(() => importRecipe("https://example.org/rice"));
});
test("extract a saved page without running markup", () => {
  const d = importRecipe(
    '<script>throw Error()</script><script type="application/ld+json">' +
      JSON.stringify({
        "@graph": [
          {
            "@type": "Recipe",
            name: "Rice &amp; beans",
            recipeYield: "6 servings",
            recipeIngredient: ["2 cups rice"],
            recipeInstructions: [{ itemListElement: [{ text: "Cook." }] }],
            totalTime: "PT1H5M",
          },
        ],
      }) +
      "</script>",
  );
  assert.equal(reviewed(d).recipe_name, "Rice & beans");
  assert.equal(d.instructions, "Cook.");
  assert.equal(d.total_time, "65 min");
});
test("combine compatible units and keep ranges and pantry notes separate", () => {
  const rows = [
    "1½ cups rice",
    "1/2 cup rice",
    "500 g rice",
    "1 kg rice",
    "salt to taste",
    "salt to taste",
    "1 to 2 lemons",
  ].map((text, i) => ({ key: String(i), text, recipe: "test" }));
  const list = groupGroceries(rows);
  assert.deepEqual(
    list.map((x) => x.text),
    [
      "2 cups rice",
      "1500 g rice",
      "salt to taste",
      "salt to taste",
      "1 to 2 lemons",
    ],
  );
  assert.equal(list[0].sources.length, 2);
});
test("lunch portions scale one batch, actual leftovers do not rebuy ingredients", () => {
  const b = { portions: 4, packed: 2, lunch: "2026-12-26", actual: 1 };
  const r = { ...blankRecipe, id: "9", ingredients: "1 cup rice\nFresh herbs" };
  const items = purchases(r, "x", b);
  assert.equal(groupGroceries(items)[0].text, "1 1/2 cups rice");
  assert.equal(balance(b), -1);
  assert.deepEqual(items, purchases(r, "x", { ...b, actual: null }));
  assert.notEqual(items[0].key, purchases(r, "x")[0].key);
});
import { readRecipePage, recipeURL } from "../libs/recipe-page";
test("supported page imports retain attribution and restrict redirects", async () => {
  const url = "https://www.budgetbytes.com/chili/";
  assert.equal(recipeURL(url + "?utm_source=x").href, url);
  assert.throws(() => recipeURL("https://example.com/dish"));
  const draft = await readRecipePage(
    url,
    async () =>
      new Response(
        '<script type="application/ld+json">{"@type":"Recipe","name":"Chili","recipeIngredient":["beans"]}</script>',
        { headers: { "content-type": "text/html" } },
      ),
  );
  assert.equal(draft.description, url);
  assert.equal(draft.recipe_name, "Chili");
  await assert.rejects(
    readRecipePage(url, async () =>
      Response.redirect("https://example.com/dish"),
    ),
  );
});
