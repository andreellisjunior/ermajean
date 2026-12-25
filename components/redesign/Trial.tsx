"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { format, addDays } from "date-fns";
import { recipes } from "./examples";
import type { Recipe } from "@/types";
import { purchases, linesOf, type Batch } from "@/libs/kitchen";
import { BatchEditor, GroceryRows, ImportBox } from "./KitchenTools";
import "./trial.css";

type Dish = { id: string; date: string; batch?: Batch };
type Kitchen = {
  book: Recipe[];
  plan: Dish[];
  checked: string[];
  selected: string;
};
const key = "ej-trial-v1";
const initial: Kitchen = {
  book: recipes,
  selected: recipes[0].id,
  plan: [],
  checked: [],
};
export default function Trial() {
  const [state, update] = useState(initial),
    [ready, enable] = useState(false),
    [notice, warn] = useState("");
  const { book, selected, plan, checked } = state;
  const [day, setDay] = useState(""),
    [editing, setEditing] = useState(false);
  useEffect(() => {
    const now = new Date(),
      today = format(now, "yyyy-MM-dd");
    setDay(today);
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Kitchen;
        if (
          !Array.isArray(parsed.book) ||
          !parsed.book.length ||
          !Array.isArray(parsed.plan) ||
          !Array.isArray(parsed.checked)
        )
          throw Error();
        update(parsed);
      } else
        update({
          ...initial,
          plan: [
            {
              date: today,
              id: initial.selected,
              batch: {
                portions: 4,
                packed: 2,
                actual: null,
                lunch: format(addDays(now, 1), "yyyy-MM-dd"),
              },
            },
          ],
        });
    } catch {
      warn(
        "Browser storage unavailable. Changes may only last until you close this page.",
      );
    }
    enable(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        warn("Storage full or disabled. Download your plan before leaving.");
      }
  }, [ready, state]);
  const recipe = book.find((r) => r.id === selected) || book[0];
  const items = plan.flatMap((m) => {
    const r = book.find((v) => v.id === m.id);
    return r ? purchases(r, m.date, m.batch) : [];
  });
  const existing = plan.find((m) => m.date === day);
  const [alert, setAlert] = useState("");
  function change(plan: Dish[]) {
    update((old) => ({
      ...old,
      plan: plan.sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setAlert("");
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "ermajean-kitchen.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <main className="ej-workspace ej-trial">
      <header>
        <Link href="/" className="ej-wordmark">
          ermajean<span>⁕</span>
        </Link>
        <div className="trial-actions">
          <button onClick={download}>Export kitchen</button>
          <button
            onClick={() => {
              if (
                confirm(
                  "Remove the recipe box, plan and checks saved in this browser?",
                )
              ) {
                update(initial);
                setAlert("");
                warn("");
              }
            }}
          >
            Reset trial
          </button>
        </div>
      </header>
      <p className="trial-label">Your kitchen · Saved on this browser only</p>
      <h1>
        Tonight’s dinner.
        <br />
        <em>Tomorrow’s lunch.</em>
      </h1>
      <p>Pick a recipe, decide how much to cook and cross off what you have.</p>
      {notice && <p role="alert">{notice}</p>}
      {ready && (
        <div className="trial-layout">
          <div>
            <section>
              <div className="trial-row">
                <h2>Recipe box</h2>
                <ImportBox
                  save={async (d) => {
                    const r = { ...d, id: crypto.randomUUID() };
                    update((s) => ({
                      ...s,
                      selected: r.id,
                      book: [r, ...s.book],
                    }));
                    setEditing(false);
                    setAlert("Recipe saved. Pick a date to plan it.");
                  }}
                />
              </div>
              <select
                aria-label="Choose a recipe"
                value={recipe.id}
                onChange={(e) => {
                  update({ ...state, selected: e.target.value });
                  setEditing(false);
                  setAlert("");
                }}
              >
                {book.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.recipe_name}
                  </option>
                ))}
              </select>
              <div className="trial-dish">
                {recipe.id.startsWith("demo-") && (
                  <Image
                    src={`/redesign/${recipe.id === "demo-chicken" ? "chicken-rice" : recipe.id === "demo-pasta" ? "chicken-pasta" : "chickpea-bowl"}.png`}
                    alt=""
                    width={130}
                    height={115}
                  />
                )}
                <div>
                  <h3>{recipe.recipe_name}</h3>
                  <p>
                    Serves {recipe.servings} · {recipe.total_time}
                  </p>
                  <button onClick={() => setEditing(!editing)}>
                    {editing ? "Hide recipe" : "See ingredients and steps"}
                  </button>
                </div>
              </div>
              {editing && (
                <>
                  <p>{recipe.description}</p>
                  <ul>
                    {linesOf(recipe.ingredients).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                  <ol>
                    {linesOf(recipe.instructions).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ol>
                </>
              )}
              <div className="trial-row">
                <label>
                  Dinner date
                  <input
                    type="date"
                    required
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                  />
                </label>
                <button
                  className="ej-button"
                  disabled={!day || existing?.id === selected}
                  onClick={() => {
                    if (
                      existing &&
                      !confirm("Replace this dinner and its lunch plan?")
                    )
                      return;
                    change([
                      ...plan.filter((m) => m.date !== day),
                      { id: selected, date: day },
                    ]);
                    setDay(
                      format(
                        addDays(new Date(day + "T12:00:00"), 1),
                        "yyyy-MM-dd",
                      ),
                    );
                  }}
                >
                  {existing?.id === selected
                    ? "Already planned"
                    : existing
                      ? "Replace dinner"
                      : "Plan dinner"}
                </button>
              </div>
              {alert && <p role="status">{alert}</p>}
            </section>
            <section>
              <h2>On the menu</h2>
              {!plan.length && <p>Pick a dinner to start your grocery list.</p>}
              {plan.map((m) => {
                const dish = book.find((r) => r.id === m.id)!;
                return (
                  <article key={m.date + m.id}>
                    <div className="trial-row">
                      <div>
                        <small>
                          {format(
                            new Date(m.date + "T12:00:00"),
                            "EEEE, MMM d",
                          )}
                        </small>
                        <h3>{dish.recipe_name}</h3>
                      </div>
                      <button
                        onClick={() => change(plan.filter((d) => d !== m))}
                      >
                        Remove
                      </button>
                    </div>
                    <BatchEditor
                      date={m.date}
                      serves={parseInt(dish.servings) || 1}
                      value={m.batch}
                      save={async (b) =>
                        change(
                          plan.map((v) =>
                            v === m ? { ...m, batch: b ?? undefined } : v,
                          ),
                        )
                      }
                    />
                  </article>
                );
              })}
            </section>
          </div>
          <section className="ej-shopping">
            <div className="trial-row">
              <h2>Shopping list</h2>
              <button onClick={() => window.print()}>Print</button>
            </div>
            <p>
              All planned dinners, including extra portions. Check your pantry
              first.
            </p>
            {!items.length && <p>No ingredients yet.</p>}
            <GroceryRows
              items={items}
              checked={checked}
              change={async (rows, on) => {
                const keys = rows.map((r) => r.key);
                update((s) => ({
                  ...s,
                  checked: on
                    ? [...new Set([...s.checked, ...keys])]
                    : s.checked.filter((k) => !keys.includes(k)),
                }));
              }}
            />
            {checked.length > 0 && (
              <button onClick={() => update({ ...state, checked: [] })}>
                Clear checkmarks
              </button>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
