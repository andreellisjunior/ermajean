"use client";
import { useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import {
  type Batch,
  balance,
  groupGroceries,
  type Purchase,
} from "@/libs/kitchen";
import {
  importRecipe,
  blankRecipe,
  reviewed,
  type Draft,
} from "@/libs/recipe-import";
import Modal from "@/components/ui/Modal";
import { DialogTitle } from "@headlessui/react";
import "./tools.css";

export function ImportBox({ save }: { save: (d: Draft) => Promise<void> }) {
  const [open, setOpen] = useState(false),
    [raw, setRaw] = useState(""),
    [draft, setDraft] = useState<Draft | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    if (!/^https?:\/\/\S+$/i.test(raw.trim())) return parse(raw);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/recipe-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: raw.trim() }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || "Could not read the link.");
        return;
      }
      setDraft(body);
    } catch {
      setError("Could not fetch the recipe. Try pasting the text.");
    } finally {
      setBusy(false);
    }
  }
  function parse(input: string) {
    setError("");
    try {
      setDraft(importRecipe(input));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <button
        className="ej-button ej-button-light"
        onClick={() => setOpen(true)}
      >
        Import recipe
      </button>
      <Modal
        open={open}
        setOpen={(v) => {
          if (!busy) setOpen(v);
        }}
        height="h-auto"
      >
        <DialogTitle className="ej-dialog-title">
          {draft ? "Check your recipe" : "Bring a favorite"}
        </DialogTitle>
        <div className="ej-tools">
          {!draft ? (
            <>
              <p>
                Paste a supported link or recipe text, or open a saved webpage,
                JSON or text file. Check servings and credit the source before
                saving privately.
              </p>
              <details>
                <summary>Supported links</summary>Public recipe pages from
                Budget Bytes, Allrecipes, Simply Recipes, Love and Lemons,
                Cookie and Kate, Spend With Pennies, RecipeTin Eats, BBC Good
                Food, Skinnytaste, Serious Eats and Pinch of Yum. Some pages
                block imports or lack recipe data.
              </details>
              <textarea
                disabled={busy}
                rows={7}
                aria-label="Recipe text"
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                placeholder={
                  "Lemon pasta\nServes 2\nIngredients\n200 g pasta\n1 lemon\nDirections\nBoil pasta. Toss with lemon."
                }
              />
              <label>
                Recipe file
                <input
                  type="file"
                  disabled={busy}
                  accept=".html,.htm,.json,.txt"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    e.target.value = "";
                    if (file.size > 2500000)
                      return setError("File must be under 2.5 MB.");
                    try {
                      parse(await file.text());
                    } catch {
                      setError("Could not read this file.");
                    }
                  }}
                />
              </label>
              <button className="ej-button" disabled={busy} onClick={load}>
                {busy ? "Reading recipe…" : "Review recipe"}
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  setError("");
                  setDraft({ ...blankRecipe });
                }}
              >
                Type it in instead
              </button>
            </>
          ) : (
            <form
              className="ej-tools"
              onSubmit={async (e) => {
                e.preventDefault();
                if (busy) return;
                setBusy(true);
                setError("");
                try {
                  reviewed(draft);
                  await save(draft);
                  setDraft(null);
                  setRaw("");
                  setOpen(false);
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {(
                [
                  ["recipe_name", "Recipe name"],
                  ["servings", "Original servings"],
                  ["total_time", "Total time"],
                  ["ingredients", "Ingredients · one per line"],
                  ["instructions", "Steps · one per line"],
                  ["description", "Source or notes"],
                ] as const
              ).map(([key, label]) => {
                const props = {
                  value: draft[key],
                  required: key !== "description",
                  onChange: (
                    e: React.ChangeEvent<
                      HTMLInputElement | HTMLTextAreaElement
                    >,
                  ) => setDraft({ ...draft, [key]: e.target.value }),
                };
                return (
                  <label key={key}>
                    {label}
                    {key === "ingredients" || key === "instructions" ? (
                      <textarea rows={4} {...props} />
                    ) : (
                      <input
                        type={key === "servings" ? "number" : "text"}
                        min="1"
                        max="100"
                        {...props}
                      />
                    )}
                  </label>
                );
              })}
              <button className="ej-button" disabled={busy}>
                {busy ? "Saving…" : "Save recipe"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setDraft(null);
                }}
              >
                Back to import
              </button>
            </form>
          )}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
      </Modal>
    </>
  );
}

export function BatchEditor({
  date,
  serves,
  value,
  save,
}: {
  date: string;
  serves: number;
  value?: Batch;
  save: (b: Batch | null) => Promise<void>;
}) {
  const [editing, edit] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const first = format(addDays(parseISO(date), 1), "yyyy-MM-dd");
  const delta = value ? balance(value) : 0;
  async function commit(b: Batch | null) {
    setPending(true);
    setError("");
    try {
      await save(b);
      edit(false);
    } catch {
      setError("Could not save portions. Try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="ej-batch">
      {value && (
        <div aria-live="polite">
          <strong>Cook {value.portions + value.packed} portions</strong>
          <p>
            {value.portions} for this meal · {value.packed} for lunch on{" "}
            {format(parseISO(value.lunch), "MMM d")}
          </p>
          {value.actual !== null && (
            <p>
              {delta === 0
                ? "Lunch covered."
                : delta > 0
                  ? `${delta} extra after lunch.`
                  : `Short by ${-delta}. Plan a top-up or adjust lunch.`}
            </p>
          )}
        </div>
      )}
      {editing ? (
        <form
          className="ej-tools"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void commit({
              portions: Number(f.get("now")),
              packed: Number(f.get("packed")),
              lunch: String(f.get("lunch")),
              actual: f.get("actual") === "" ? null : Number(f.get("actual")),
            });
          }}
        >
          <label>
            Eating now
            <input
              name="now"
              type="number"
              min="1"
              max="100"
              required
              defaultValue={value?.portions ?? serves}
            />
          </label>
          <label>
            Pack for later
            <input
              name="packed"
              type="number"
              min="1"
              max="100"
              required
              defaultValue={value?.packed ?? 2}
            />
          </label>
          <label>
            Lunch date
            <input
              name="lunch"
              type="date"
              min={first}
              required
              defaultValue={value?.lunch ?? first}
            />
          </label>
          <label>
            Actual portions left
            <input
              name="actual"
              type="number"
              min="0"
              max="200"
              placeholder="After cooking"
              defaultValue={value?.actual ?? ""}
            />
          </label>
          <small>
            Actual leftovers only change the lunch count. Your original shopping
            quantities stay put.
          </small>
          <button disabled={pending} className="ej-button">
            Save portions
          </button>
          {value && (
            <button
              type="button"
              disabled={pending}
              onClick={() => commit(null)}
            >
              Clear lunch and reset yield
            </button>
          )}
          <button type="button" disabled={pending} onClick={() => edit(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button type="button" onClick={() => edit(true)}>
          {value ? "Update leftovers" : "Plan leftovers"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function GroceryRows({
  items,
  checked,
  change,
}: {
  items: Purchase[];
  checked: string[];
  change: (rows: Purchase[], next: boolean) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const groups = groupGroceries(items);
  return (
    <>
      {groups.map((g) => {
        const done = g.sources.filter((s) => checked.includes(s.key)).length;
        return (
          <div className="ej-grocery" key={g.sources[0].key}>
            <label className="ej-check">
              <input
                type="checkbox"
                disabled={busy}
                checked={done === g.sources.length}
                ref={(el) => {
                  if (el)
                    el.indeterminate = done > 0 && done < g.sources.length;
                }}
                onChange={async (e) => {
                  setBusy(true);
                  try {
                    await change(g.sources, e.target.checked);
                  } finally {
                    setBusy(false);
                  }
                }}
              />
              <span>
                {g.text}
                <small>
                  {g.sources.length === 1
                    ? g.sources[0].recipe
                    : `${g.sources.length} entries · ${done} checked`}
                </small>
              </span>
            </label>
            {(g.sources.length > 1 ||
              g.sources.some((s) => s.factor && s.factor !== 1)) && (
              <details>
                <summary>See quantities</summary>
                {g.sources.map((s) => (
                  <div key={s.key}>
                    {s.recipe} · {s.text}
                    {s.factor && s.factor !== 1
                      ? " × " + Number(s.factor.toFixed(3))
                      : ""}
                  </div>
                ))}
              </details>
            )}
          </div>
        );
      })}
    </>
  );
}
