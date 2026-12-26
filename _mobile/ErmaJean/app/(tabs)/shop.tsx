import { useState } from "react";
import { Text, View, Pressable, Share } from "react-native";
import { router } from "expo-router";
import { Page, Title, S, Action, C } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { purchases, pantryGroups, aisle } from "@/kitchen/kitchen";
import { today, Row, Chip, Input } from "@/kitchen/ui";
import { datesFrom } from "@/kitchen/household";
export default function Shop() {
  const { state, home, status, save, update } = useBox();
  const [all, scope] = useState(false),
    [hide, filter] = useState(false),
    [pantry, open] = useState(false);
  const days = datesFrom(today());
  const rows = state.plan
    .filter((m) => (all ? m.date >= days[0] : days.includes(m.date)))
    .flatMap((m) =>
      purchases(
        state.book.find((r) => r.id === m.id)!,
        m.date,
        m.batch,
      ),
    );
  const groups = pantryGroups(rows, home.pantry).map((g) => ({
    ...g,
    section: g.covered ? "In your pantry" : aisle(g.text),
    done: g.sources.every((s) => state.checked.includes(s.key)),
  }));
  const needed = groups.filter((g) => !g.done && !g.covered);
  const sections = [
    ...new Set((hide ? needed : groups).map((g) => g.section)),
  ].sort();
  return (
    <Page>
      <Title>Shopping list</Title>
      <Row>
        <Chip label="Next 7 days" active={!all} onPress={() => scope(false)} />
        <Chip label="Upcoming" active={all} onPress={() => scope(true)} />
      </Row>
      <Text style={S.body}>
        {needed.length} to pick up · {status}
      </Text>
      <Row>
        <Chip label="Needed only" active={hide} onPress={() => filter(!hide)} />
        <Chip label="Pantry" active={pantry} onPress={() => open(!pantry)} />
      </Row>
      {pantry && (
        <Input
          lines
          label="On hand · one quantity and ingredient per line"
          value={home.pantry}
          onChange={(v) => update({ pantry: v.slice(0, 1000) })}
        />
      )}
      {needed.length > 0 && (
        <Action
          secondary
          label="Share shopping list"
          onPress={() =>
            void Share.share({
              message: sections
                .map((s) =>
                  [
                    s,
                    ...needed
                      .filter((g) => g.section === s)
                      .map((g) => "• " + g.text),
                  ].join("\n"),
                )
                .filter((s) => s.includes("\n"))
                .join("\n\n"),
            })
          }
        />
      )}
      {!groups.length ? (
        <Action
          label="Plan dinners to start"
          onPress={() => router.push("/(tabs)/meal-plans")}
        />
      ) : (
        !needed.length && <Text style={S.heading}>All set!</Text>
      )}
      {sections.map((s) => (
        <View key={s} style={S.card}>
          <Text style={S.heading}>{s}</Text>
          {groups
            .filter((g) => g.section === s)
            .map((g) => {
              const keys = g.sources.map((v) => v.key);
              return (
                <Pressable
                  key={keys[0]}
                  disabled={g.covered}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: g.done || g.covered }}
                  style={{
                    paddingVertical: 10,
                    gap: 4,
                    borderTopWidth: 1,
                    borderColor: C.line,
                  }}
                  onPress={() =>
                    save((k) => ({
                      ...k,
                      checked: g.done
                        ? k.checked.filter((v) => !keys.includes(v))
                        : [...k.checked, ...keys],
                    }))
                  }
                >
                  <Text
                    style={[
                      S.body,
                      g.done && { textDecorationLine: "line-through" },
                    ]}
                  >
                    {g.done || g.covered ? "✓  " : "○  "}
                    {g.text}
                  </Text>
                  <Text style={S.small}>
                    {g.original && !g.covered
                      ? "From " + g.original + " · "
                      : ""}
                    {[...new Set(g.sources.map((v) => v.recipe))].join(", ")}
                  </Text>
                </Pressable>
              );
            })}
        </View>
      ))}
    </Page>
  );
}
