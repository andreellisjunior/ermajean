import { Pressable, Text, View } from "react-native";
import { S, C, Field } from "@/components/redesign/ui";
import { Haptic } from "@/utils/haptics";
import { format } from "date-fns";
export const today = () => format(new Date(), "yyyy-MM-dd");
export function Chip({
  label,
  onPress,
  active = false,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        Haptic.selection();
        onPress();
      }}
      style={{
        borderRadius: 24,
        backgroundColor: active ? C.green : C.sage,
        paddingHorizontal: 14,
        minHeight: 44,
        paddingVertical: 10,
        justifyContent: "center",
      }}
    >
      <Text
        style={[
          S.body,
          {
            fontSize: 14,
            color: active ? C.white : C.green,
            fontWeight: "600",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Row({ children }: { children: React.ReactNode }) {
  return <View style={[S.row, { flexWrap: "wrap", gap: 8 }]}>{children}</View>;
}
export function Input({
  label,
  value,
  onChange,
  lines = false,
  number = false,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  lines?: boolean;
  number?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={S.small}>{label}</Text>
      <Field
        testID={label}
        autoCorrect={false}
        smartInsertDelete={false}
        accessibilityLabel={label}
        keyboardType={number ? "number-pad" : "default"}
        value={value}
        onChangeText={onChange}
        multiline={lines}
      />
    </View>
  );
}
