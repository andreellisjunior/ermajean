import { useState } from "react";
import { Text, View, Alert } from "react-native";
import { router } from "expo-router";
import { addDays, parseISO, format } from "date-fns";
import { Page, Title, S, Action } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import {
  datesFrom,
  suggestedWeek,
  leftovers,
  findRecipes,
} from "@/kitchen/household";
import { today, Row, Chip, Input } from "@/kitchen/ui";
import { alarms, schedule, cancel } from "@/kitchen/reminders";
import type { Dish } from "@/kitchen/sync";
import { balance } from "@/kitchen/kitchen";
const shift = (s: string, n: number) =>
  format(addDays(parseISO(s), n), "yyyy-MM-dd");
const label = (s: string) => format(parseISO(s), "EEE, MMM d");
export default function Plan() {
  const { home, state, owner, update, save } = useBox();
  const [start, move] = useState(today),
    [active, open] = useState(""),
    [q, search] = useState("");
  const days = datesFrom(start);
  function assign(date: string, d?: Dish) {
    void save((k) => ({
      ...k,
      plan: [...k.plan.filter((p) => p.date !== date), ...(d ? [d] : [])].sort(
        (a, b) => a.date.localeCompare(b.date),
      ),
    }));
    open("");
    search("");
  }
  function fill() {
    const ids = suggestedWeek(state.book, home);
    const additions = days
      .filter((date) => !state.plan.some((m) => m.date === date))
      .slice(0, ids.length)
      .map((date, i) => ({ id: ids[i], date }));
    if (!additions.length)
      return Alert.alert("No open nights or matching recipes.");
    Alert.alert(
      "Fill open nights?",
      additions
        .map(
          (d) =>
            label(d.date) +
            " · " +
            state.book.find((r) => r.id === d.id)?.recipe_name,
        )
        .join("\n") + "\nCheck ingredients for allergens.",
      [
        { text: "Cancel" },
        {
          text: "Add dinners",
          onPress: () =>
            void save((k) => ({
              ...k,
              plan: [
                ...k.plan,
                ...additions.filter(
                  (d) => !k.plan.some((m) => m.date === d.date),
                ),
              ],
            })),
        },
      ],
    );
  }
  return (
    <Page>
      <Title>Dinner plans</Title>
      <Row>
        <Chip label="‹ Week" onPress={() => move(shift(start, -7))} />
        <Chip label="Today" onPress={() => move(today())} />
        <Chip label="Week ›" onPress={() => move(shift(start, 7))} />
      </Row>
      <Text style={S.heading}>
        {label(start)} – {label(days[6])}
      </Text>
      <Action label="Suggest from my keepers" onPress={fill} />
      <Action
        secondary
        label="Draft a new week"
        onPress={() =>
          router.push({
            pathname: "/generate-modal",
            params: { mode: "week", start },
          })
        }
      />
      {days.map((date) => {
        const dish = state.plan.find((d) => d.date === date),
          meal = state.book.find((m) => m.id === dish?.id);
        return (
          <View key={date} style={S.card}>
            <Text style={S.small}>
              {label(date)}
              {date === today() ? " · TONIGHT" : ""}
            </Text>
            {meal && dish && (
              <>
                <Text
                  style={S.heading}
                  accessibilityRole="link"
                  onPress={() =>
                    router.push({
                      pathname: "/recipe/[id]",
                      params: { id: meal.id },
                    })
                  }
                >
                  {meal.recipe_name}
                </Text>
                <Batch
                  key={JSON.stringify(dish)}
                  dish={dish}
                  change={(d) => assign(date, d)}
                />
                <Row>
                  {alarms(owner, [dish])
                    .filter((a) => a.date.getTime() > Date.now())
                    .map((a) => (
                      <Chip
                        label={
                          a.id.startsWith("lunch")
                            ? "Lunch · 8 am"
                            : "Dinner · 5 pm"
                        }
                        key={a.id}
                        onPress={() =>
                          Alert.alert(
                            "Reminder · " + label(format(a.date, "yyyy-MM-dd")),
                            a.body,
                            [
                              { text: "Cancel" },
                              {
                                text: "Remove",
                                onPress: () => void cancel(a.id),
                              },
                              {
                                text: "Schedule",
                                onPress: () =>
                                  void schedule(a.id, a.date, a.body).then(
                                    (ok) => {
                                      if (ok) Alert.alert("Reminder set");
                                    },
                                  ),
                              },
                            ],
                          )
                        }
                      />
                    ))}
                </Row>
              </>
            )}
            <Row>
              <Chip
                label={
                  active === date ? "Close" : meal ? "Swap" : "+ Add dinner"
                }
                active={active === date}
                onPress={() => {
                  open(active === date ? "" : date);
                  search("");
                }}
              />
              {meal && <Chip label="Clear" onPress={() => assign(date)} />}
            </Row>
            {active === date && (
              <>
                <Input label="Choose a keeper" value={q} onChange={search} />
                {findRecipes(state.book, home, q, false)
                  .slice(0, 15)
                  .map((m) => (
                    <Chip
                      key={m.id}
                      label={m.recipe_name}
                      onPress={() => assign(date, { date, id: m.id })}
                    />
                  ))}
              </>
            )}
          </View>
        );
      })}
      <Text style={S.heading}>Leftovers</Text>
      {leftovers(state, today()).map((l) => (
        <View key={l.key} style={S.card}>
          <Text style={S.body}>{l.label}</Text>
          <Chip
            label={home.used.includes(l.key) ? "Used · undo" : "Mark used"}
            onPress={() =>
              update({
                used: home.used.includes(l.key)
                  ? home.used.filter((v) => v !== l.key)
                  : [...home.used, l.key],
              })
            }
          />
        </View>
      ))}
      <Action
        label="Use my leftovers"
        onPress={() => router.push("/generate-modal?mode=leftovers")}
      />
    </Page>
  );
}
function Batch({ dish, change }: { dish: Dish; change: (d: Dish) => void }) {
  const { home } = useBox(),
    b = dish.batch;
  const [editing, edit] = useState(false),
    [people, count] = useState(String(b?.portions ?? home.people)),
    [pack, set] = useState(String(b?.packed ?? 1)),
    [actual, record] = useState(String(b?.actual ?? "")),
    [lunch, date] = useState(b?.lunch ?? shift(dish.date, 1));
  return (
    <>
      <Chip
        label={
          editing
            ? "Close"
            : b
              ? "Cook " +
                (b.portions + b.packed) +
                " · Pack " +
                b.packed +
                " for " +
                label(b.lunch)
              : "+ Plan leftovers"
        }
        onPress={() => edit(!editing)}
      />
      {b && b.actual !== null && (
        <Text style={S.body}>
          {b.actual} left ·{" "}
          {balance(b) < 0 ? -balance(b) + " short" : balance(b) + " extra"}
        </Text>
      )}
      {editing && (
        <>
          <Input
            label="Dinner portions"
            number
            value={people}
            onChange={count}
          />
          <Input label="Lunch portions" number value={pack} onChange={set} />
          <Row>
            {[1, 2, 3].map((n) => (
              <Chip
                key={n}
                active={lunch === shift(dish.date, n)}
                label={label(shift(dish.date, n))}
                onPress={() => date(shift(dish.date, n))}
              />
            ))}
          </Row>
          <Input
            label="Actually left after dinner (optional)"
            number
            value={actual}
            onChange={record}
          />
          <Action
            label="Save portions"
            onPress={() => {
              if (
                ![people, pack].every((s) => /^([1-9]\d?|100)$/.test(s)) ||
                (actual && (!/^\d+$/.test(actual) || +actual > 200))
              )
                return Alert.alert(
                  "Use 1–100 portions and 0–200 actual leftovers.",
                );
              change({
                ...dish,
                batch: {
                  portions: +people,
                  packed: +pack,
                  actual: actual === "" ? null : +actual,
                  lunch,
                },
              });
              edit(false);
            }}
          />
          {b && (
            <Chip
              label="Remove lunch"
              onPress={() => change({ id: dish.id, date: dish.date })}
            />
          )}
        </>
      )}
    </>
  );
}
