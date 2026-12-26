import { mealKey } from "../../kitchen/sync";
import { Expression } from "@/components/redesign/ErmaJean";
import { useState } from "react";
import { Text, View, Pressable, Share, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { randomUUID } from "expo-crypto";
import {
  Ellipsis,
  Leaf,
  Drumstick,
  Snowflake,
  Milk,
  CookingPot,
} from "lucide-react-native";
import { isValid, parseISO } from "date-fns";
import { Page, Title, S, Action, C } from "@/components/redesign/ui";
import { Sheet } from "@/components/redesign/sheet";
import { useBox } from "@/kitchen/provider";
import { purchases, pantryGroups, aisle } from "@/kitchen/kitchen";
import { today, Row, Chip, Input } from "@/kitchen/ui";
import { CheckBox, minor } from "@/kitchen/visual";
import { datesFrom } from "@/kitchen/household";
const aisles: Record<string, typeof Leaf> = {
  Produce: Leaf,
  "Dairy & eggs": Milk,
  "Meat & seafood": Drumstick,
  Frozen: Snowflake,
};
function AisleTitle({ name }: { name: string }) {
  const Icon = aisles[name] ?? CookingPot;
  return (
    <View style={[S.row, { paddingBottom: 7, gap: 7 }]}>
      <Icon color={name === "Produce" ? C.green : C.tomato} size={19} />
      <Text style={minor}>{name}</Text>
    </View>
  );
}
export default function Shop() {
  const { state, home, status, save, update } = useBox();
  const { week } = useLocalSearchParams<{ week?: string }>();
  const [all, scope] = useState(false),
    [got, filter] = useState(false),
    [pane, open] = useState(""),
    [entry, write] = useState("");
  const start =
    week && /^\d{4}-\d\d-\d\d$/.test(week) && isValid(parseISO(week))
      ? week
      : today();
  const days = datesFrom(start);
  const meals = state.plan.filter((m) =>
    all ? m.date >= today() : days.includes(m.date),
  );
  const rows = meals.flatMap((m) =>
    purchases(
      state.book.find((r) => r.id === m.id)!,
      mealKey(m),
      m.batch,
    ),
  );
  const extras = home.extras ?? [];
  const groups = pantryGroups(rows, home.pantry)
    .map((g) => {
      const keys = g.sources.map((s) => s.key),
        done = g.sources.every((s) => state.checked.includes(s.key));
      return {
        key: keys[0],
        text: g.text,
        section: g.covered ? "In your pantry" : aisle(g.text),
        done: done || g.covered,
        toggle: () =>
          g.covered
            ? open("Pantry")
            : void save((k) => ({
                ...k,
                checked: done
                  ? k.checked.filter((v) => !keys.includes(v))
                  : [...k.checked, ...keys],
              })),
        info: () =>
          Alert.alert(
            g.text,
            [
              g.original ? "Before pantry · " + g.original : "",
              ...g.sources.map((v) => v.recipe + " · " + v.text),
            ]
              .filter(Boolean)
              .join("\n"),
          ),
      };
    })
    .concat(
      extras.map((item) => ({
        key: item.id,
        text: item.text,
        section: aisle(item.text),
        done: item.done,
        toggle: () =>
          update({
            extras: extras.map((v) =>
              v.id === item.id ? { ...v, done: !v.done } : v,
            ),
          }),
        info: () =>
          Alert.alert(item.text, "Added on this device", [
            { text: "Cancel" },
            {
              text: "Remove",
              onPress: () =>
                update({ extras: extras.filter((v) => v.id !== item.id) }),
            },
          ]),
      })),
    );
  const needed = groups.filter((g) => !g.done),
    visible = groups.filter((g) => g.done === got);
  const sections = [...new Set(visible.map((g) => g.section))].sort(
    (a, b) =>
      Number(b === "Produce") - Number(a === "Produce") || a.localeCompare(b),
  );
  const share = () =>
    Share.share({
      message: [...new Set(needed.map((g) => g.section))]
        .map(
          (s) =>
            s +
            "\n" +
            needed
              .filter((g) => g.section === s)
              .map((g) => "• " + g.text)
              .join("\n"),
        )
        .join("\n\n"),
    });
  return (
    <Page
      footer={
        <>
          <Action
            secondary
            label="＋ Add an item"
            onPress={() => open("Add an item")}
          />
          <Text style={[S.small, { textAlign: "center" }]}>
            From {meals.length} planned meals · {status}
          </Text>
          <Action
            green
            disabled={!needed.length}
            label="Share list"
            onPress={() => void share()}
          />
        </>
      }
    >
      <Title>Check the fridge{"\n"}first, boss.</Title>
      <View style={S.row}>
        <Expression
          pose={groups.length && !needed.length ? "proud" : "shopping"}
          size={70}
        />
        <Text style={[S.body, { flex: 1 }]}>
          You might have dinner halfway handled.
        </Text>
        <Chip label="Pantry" onPress={() => open("Pantry")} />
      </View>
      <View
        style={{
          flexDirection: "row",
          borderRadius: 28,
          backgroundColor: C.sage,
        }}
      >
        {[false, true].map((t) => (
          <Pressable
            key={String(t)}
            accessibilityRole="tab"
            accessibilityState={{ selected: t === got }}
            onPress={() => filter(t)}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              minHeight: 48,
              borderRadius: 26,
              backgroundColor: t === got ? C.tomato : C.sage,
            }}
          >
            <Text
              style={[
                S.body,
                { fontWeight: "700", color: t === got ? C.white : C.ink },
              ]}
            >
              {t
                ? "Got it (" + (groups.length - needed.length) + ")"
                : "To buy (" + needed.length + ")"}
            </Text>
          </Pressable>
        ))}
      </View>
      {!visible.length && (
        <Text style={S.body}>
          {got
            ? "Check off items as you shop."
            : groups.length
              ? "You’re all set!"
              : "Plan dinner or add an item to start."}
        </Text>
      )}
      {sections.map((s) => (
        <View key={s}>
          <AisleTitle name={s} />
          {visible
            .filter((g) => g.section === s)
            .map((g) => {
              const match = g.text.match(
                /^(\d+(?:[./]\d+| \d+\/\d+)?(?: (?:cups?|tbsp|tsp|oz|g|kg|ml|lb|cans?|bags?))?) (.+)$/i,
              );
              return (
                <View
                  key={g.key}
                  style={[S.row, { borderTopWidth: 1, borderColor: C.line }]}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: g.done }}
                    style={[S.row, { flex: 1, minHeight: 50 }]}
                    onPress={g.toggle}
                  >
                    <CheckBox checked={g.done} />
                    <Text
                      style={[
                        S.body,
                        { flex: 1 },
                        g.done && { textDecorationLine: "line-through" },
                      ]}
                    >
                      {(match?.[2] ?? g.text).replace(/^./, (s) =>
                        s.toUpperCase(),
                      )}
                    </Text>
                    <Text style={S.small}>{match?.[1]}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Details for " + g.text}
                    style={{
                      width: 44,
                      height: 46,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    onPress={g.info}
                  >
                    <Ellipsis color={C.green} />
                  </Pressable>
                </View>
              );
            })}
        </View>
      ))}
      <Row>
        <Chip
          label={start === today() ? "Next 7 days" : start}
          active={!all}
          onPress={() => scope(false)}
        />
        <Chip label="Upcoming" active={all} onPress={() => scope(true)} />
        {week && (
          <Chip
            label="Today"
            onPress={() => {
              scope(false);
              router.setParams({ week: "" });
            }}
          />
        )}
      </Row>
      <Sheet title={pane} visible={!!pane} onClose={() => open("")}>
        {pane === "Pantry" ? (
          <Input
            lines
            label="On hand · one quantity and ingredient per line"
            value={home.pantry}
            onChange={(v) => update({ pantry: v.slice(0, 1000) })}
          />
        ) : (
          <>
            <Input
              label="Item and quantity · saved on this device"
              value={entry}
              onChange={(v) => write(v.slice(0, 150))}
            />
            <Action
              label="Add to list"
              disabled={!entry.trim()}
              onPress={() => {
                update({
                  extras: [
                    ...extras,
                    { id: randomUUID(), done: false, text: entry.trim() },
                  ],
                });
                write("");
                filter(false);
                open("");
              }}
            />
          </>
        )}
      </Sheet>
    </Page>
  );
}
