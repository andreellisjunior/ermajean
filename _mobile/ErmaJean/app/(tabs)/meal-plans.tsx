import { Swipe } from "@/components/redesign/marks";
import { useState } from "react";
import { Text, View, Alert, Pressable } from "react-native";
import { router } from "expo-router";
import { addDays, parseISO, format } from "date-fns";
import { Page, Title, S, Action, C } from "@/components/redesign/ui";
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
import { Sheet } from "@/components/redesign/sheet";
import { ChevronLeft, ChevronRight, Ellipsis, Plus } from "lucide-react-native";
import { DishImage, Ribbon, spread, minor, viewRecipe } from "@/kitchen/visual";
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
      plan: [
        ...k.plan.filter(
          (p) => (p.slot ?? "dinner") !== "dinner" || p.date !== date,
        ),
        ...(d ? [d] : []),
      ].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    open("");
    search("");
  }
  function fill() {
    const ids = suggestedWeek(state.book, home);
    const additions = days
      .filter(
        (date) =>
          !state.plan.some(
            (m) => (m.slot ?? "dinner") === "dinner" && m.date === date,
          ),
      )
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
                  (d) =>
                    !k.plan.some(
                      (m) =>
                        (m.slot ?? "dinner") === "dinner" && m.date === d.date,
                    ),
                ),
              ],
            })),
        },
      ],
    );
  }
  const [menu, close] = useState(false);
  const date = active,
    dish = state.plan.find(
      (m) => (m.slot ?? "dinner") === "dinner" && m.date === active,
    ),
    meal = state.book.find((r) => r.id === dish?.id);
  const nights = leftovers(state, today());
  return (
    <Page
      tools={<Chip label="Plan ＋" onPress={() => close(true)} />}
      footer={
        <Action
          label="Build shopping list"
          onPress={() =>
            router.push({ pathname: "/(tabs)/shop", params: { week: start } })
          }
        />
      }
    >
      <View>
        <Title>This week, loosely.</Title>
        <Text style={S.body}>Plan a few. Leave room for life.</Text>
      </View>
      <View style={spread}>
        <Pressable
          accessibilityLabel="Previous week"
          hitSlop={10}
          onPress={() => move(shift(start, -7))}
        >
          <ChevronLeft color={C.ink} />
        </Pressable>
        <Text
          accessibilityRole="button"
          accessibilityLabel="Return to today"
          onPress={() => move(today())}
          style={[minor, { paddingVertical: 9 }]}
        >
          {format(parseISO(start), "MMMM d")} –{" "}
          {format(
            parseISO(days[6]),
            start.slice(0, 7) === days[6].slice(0, 7) ? "d" : "MMM d",
          )}
        </Text>
        <Pressable
          accessibilityLabel="Next week"
          hitSlop={10}
          onPress={() => move(shift(start, 7))}
        >
          <ChevronRight color={C.ink} />
        </Pressable>
      </View>
      <View style={{ gap: 6 }}>
        {days.map((day) => {
          const dinner = state.plan.find(
              (m) => (m.slot ?? "dinner") === "dinner" && m.date === day,
            ),
            r = state.book.find((v) => v.id === dinner?.id),
            packed = state.plan.find(
              (m) => m.batch?.lunch === day && m.batch.actual !== 0,
            );
          const choose = () => {
            open(day);
            search("");
          };
          return (
            <View key={day}>
              {state.plan
                .filter((p) => p.date === day && p.slot && p.slot !== "dinner")
                .map((p) => (
                  <View key={p.slot} style={S.row}>
                    <Pressable
                      style={{ flex: 1, padding: 10 }}
                      onPress={() => viewRecipe(p.id)}
                    >
                      <Text style={S.small}>
                        {label(day)} · {p.slot}
                      </Text>
                      <Text style={S.body}>
                        {state.book.find((r) => r.id === p.id)?.recipe_name}
                      </Text>
                    </Pressable>
                    <Chip
                      label="Remove"
                      onPress={() =>
                        save((k) => ({
                          ...k,
                          plan: k.plan.filter(
                            (v) => v.date !== day || v.slot !== p.slot,
                          ),
                        }))
                      }
                    />
                  </View>
                ))}
              <View
                style={[
                  S.row,
                  {
                    backgroundColor: C.white,
                    borderColor: day === today() ? "#DEBB6C" : C.line,
                    borderWidth: 1,
                    borderStyle: r ? "solid" : "dashed",
                    borderRadius: 14,
                    gap: 2,
                    paddingLeft: 10,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => (r ? viewRecipe(r.id) : choose())}
                  style={[
                    S.row,
                    {
                      gap: 9,
                      flex: 1,
                      paddingVertical: 6,
                      minHeight: r ? 76 : 60,
                    },
                  ]}
                >
                  <View style={{ width: 50 }}>
                    <View style={{ alignSelf: "flex-start" }}>
                      <Text
                        style={[minor, day === today() && { color: C.tomato }]}
                      >
                        {format(parseISO(day), "EEE")}
                      </Text>
                      {day === today() && (
                        <View
                          style={{
                            position: "absolute",
                            bottom: -5,
                            width: "100%",
                          }}
                        >
                          <Swipe color="#EABC58" />
                        </View>
                      )}
                    </View>
                    <Text style={S.small}>
                      {format(parseISO(day), "MMM d")}
                    </Text>
                  </View>
                  {r ? (
                    <DishImage meal={r} width={67} height={61} />
                  ) : (
                    <View
                      style={{
                        width: 56,
                        height: 44,
                        backgroundColor: C.sage,
                        borderRadius: 12,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Plus color={C.ink} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[minor, { fontSize: 16, lineHeight: 19 }]}
                      numberOfLines={2}
                    >
                      {r?.recipe_name ?? "Leave it open"}
                    </Text>
                    <Text style={S.small}>
                      {r
                        ? r.total_time +
                          " · Serves " +
                          (dinner?.batch
                            ? dinner.batch.packed + dinner.batch.portions
                            : r.servings)
                        : "Life happens."}
                    </Text>
                    {packed ? (
                      <Text style={S.small}>Leftovers for lunch</Text>
                    ) : (
                      r && (
                        <Text
                          numberOfLines={1}
                          style={[S.small, { fontSize: 12, color: C.green }]}
                        >
                          {dinner?.batch
                            ? "Pack " + dinner.batch.packed + " for lunch"
                            : r.description}
                        </Text>
                      )
                    )}
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Options for " + label(day)}
                  onPress={choose}
                  style={{
                    width: 44,
                    height: 50,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ellipsis color={C.ink} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
      <Ribbon large>Make extra tonight. Tomorrow-you says thanks.</Ribbon>
      <Sheet
        visible={!!active}
        title={active ? label(active) : "Dinner"}
        onClose={() => open("")}
      >
        {meal && dish && (
          <>
            <Text style={S.heading}>{meal.recipe_name}</Text>
            <Batch
              key={JSON.stringify(dish)}
              dish={dish}
              change={(d) => assign(date, d)}
            />
            <Row>
              {alarms(owner, [dish])
                .filter((a) => a.date.getTime() > new Date().getTime())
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
                              void schedule(a.id, a.date, a.body).then((ok) => {
                                if (ok) Alert.alert("Reminder set");
                              }),
                          },
                        ],
                      )
                    }
                  />
                ))}
            </Row>
          </>
        )}
        {meal && (
          <Action secondary label="Clear dinner" onPress={() => assign(date)} />
        )}
        <Input
          label={meal ? "Swap for another keeper" : "Choose a keeper"}
          value={q}
          onChange={search}
        />
        {findRecipes(state.book, home, q, false)
          .filter((r) => r.id !== dish?.id)
          .slice(0, 15)
          .map((m) => (
            <Pressable
              key={m.id}
              onPress={() => assign(date, { date, id: m.id })}
              style={S.row}
            >
              <DishImage meal={m} height={52} width={62} />
              <Text style={[S.body, { flex: 1 }]}>{m.recipe_name}</Text>
            </Pressable>
          ))}
      </Sheet>
      <Sheet title="Plan the week" visible={menu} onClose={() => close(false)}>
        <Action label="Suggest from my keepers" onPress={fill} />
        <Action
          secondary
          label="Draft a new week"
          onPress={() => {
            close(false);
            router.push({
              pathname: "/generate-modal",
              params: { mode: "week", start },
            });
          }}
        />
        <Text style={S.heading}>Leftovers</Text>
        {!nights.length && (
          <Text style={S.body}>
            Open a dinner’s ••• menu to plan lunch and record what’s left.
          </Text>
        )}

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
          onPress={() => {
            close(false);
            router.push("/generate-modal?mode=leftovers");
          }}
        />
      </Sheet>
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
