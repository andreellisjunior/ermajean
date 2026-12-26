const foods = [
  ["chicken", "Chicken"],
  ["olive oil", "Oil"],
  ["onion", "Onion"],
  ["rice", "Rice"],
  ["spinach", "Spinach"],
  ["stock", "Stock"],
  ["lemon", "Lemon"],
  ["pasta", "Pasta"],
  ["chickpea", "Chickpeas"],
  ["bread", "Bread"],
  ["garlic", "Garlic"],
  ["egg", "Eggs"],
  ["butter", "Butter"],
  ["milk", "Milk"],
  ["tomato", "Tomato"],
] as const;
export function stepFoods(lines: string[], step: string) {
  const names = new Set<string>();
  for (const line of lines) {
    const item = line.toLowerCase();
    const hit = foods.find(([word]) =>
      new RegExp("\\b" + word + "(?:s|es)?\\b").test(item),
    );
    if (!hit) continue;
    const [word, label] = hit;
    if (item.includes("stock") && !step.toLowerCase().includes("stock"))
      continue;
    const name = item.includes("stock") ? "Stock" : label;
    if (
      new RegExp(
        "\\b" +
          (name === "Stock" ? "stock" : word === "olive oil" ? "oil" : word) +
          "(s|es)?\\b",
        "i",
      ).test(step)
    )
      names.add(name);
  }
  return [...names].slice(0, 3);
}
