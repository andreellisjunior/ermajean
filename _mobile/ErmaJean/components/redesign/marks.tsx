import { View, Text, useWindowDimensions } from "react-native";
import Svg, { Path, Circle, Ellipse, G } from "react-native-svg";
const ink = "#193F32",
  red = "#BE452D",
  gold = "#EBAC39";
export const handwritten = {
  fontFamily: "Kalam",
  color: ink,
  fontSize: 21,
  lineHeight: 27,
};
export function Rays({
  color = gold,
  size = 30,
  flip = false,
}: {
  color?: string;
  size?: number;
  flip?: boolean;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 42 42"
      style={{ transform: [{ scaleX: flip ? -1 : 1 }] }}
    >
      <Path
        fill={color}
        d="M4 22Q8 5 12 3Q16 1 15 6L8 23Q5 26 4 22M15 26Q30 8 34 11Q37 14 18 29Q14 31 15 26M21 35Q40 30 40 34Q41 38 21 39Q17 37 21 35"
      />
    </Svg>
  );
}
export function Swipe({ color = red }: { color?: string }) {
  return (
    <Svg
      width="100%"
      height={10}
      viewBox="0 0 200 11"
      preserveAspectRatio="none"
    >
      <Path
        fill={color}
        d="M0 9Q8 4 41 3Q126 -3 195 4L184 5L200 8C142 4 83 6 3 11Z"
      />
    </Svg>
  );
}
export function Marker({
  children,
  color = "#F5D88D",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 7,
        paddingVertical: 1,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          inset: 0,
          transform: [{ rotate: "-2deg" }],
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 220 45"
          preserveAspectRatio="none"
        >
          <Path
            fill={color}
            d="M1 14L13 7L6 5Q128 0 218 5L211 11L220 13L212 21L219 28L208 34L216 39Q92 39 3 44L11 37L0 35L5 28L1 25L7 16Z"
          />
        </Svg>
      </View>
      {children}
    </View>
  );
}
export function Shout({
  children,
  small = false,
}: {
  children: React.ReactNode;
  small?: boolean;
}) {
  const { fontScale, width } = useWindowDimensions();
  return (
    <View style={{ alignSelf: "flex-start", maxWidth: "100%" }}>
      {children}
      {fontScale <= 1.1 && width >= 360 && (
        <View
          pointerEvents="none"
          style={{ position: "absolute", right: small ? -20 : -28, top: -6 }}
        >
          <Rays size={small ? 20 : 29} />
        </View>
      )}
    </View>
  );
}
export function Tomato() {
  return (
    <Svg width={25} height={28} viewBox="0 0 30 32">
      <Path
        d="M15 10C1 3 -4 23 9 28C27 33 36 6 19 9Z"
        fill={red}
        stroke="#973720"
        strokeWidth={1.1}
      />
      <Path
        d="M16 13Q6 19 11 11L4 7L13 8L11 2L16 8Q15 1 19 1L18 8L26 4L22 10L27 13L18 12L18 17Z"
        fill={ink}
      />
      <Path
        d="M6 16Q5 19 8 21M10 23L11 23"
        fill="none"
        stroke="#FFE3B9"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function Bubble() {
  return (
    <View
      style={{
        position: "absolute",
        right: "3%",
        top: 7,
        width: "36%",
        height: 99,
        justifyContent: "center",
        alignItems: "center",
        paddingBottom: 13,
        transform: [{ rotate: "-6deg" }],
      }}
    >
      <View style={{ position: "absolute", inset: 0 }}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 148 99"
          preserveAspectRatio="none"
        >
          <Path
            d="M32 72 C-17 60 0 5 66 4 C167 -4 167 73 84 77 L68 77 Q53 96 33 95 L45 76Z"
            fill="#FFFDF7"
            stroke={ink}
            strokeWidth={1.6}
          />
        </Svg>
      </View>
      <Text
        maxFontSizeMultiplier={1}
        style={[
          handwritten,
          { textAlign: "center", fontSize: 18, lineHeight: 21 },
        ]}
      >
        We can work{"\n"}with this.
      </Text>
    </View>
  );
}
export function PantryArt({ title, size }: { title: string; size: number }) {
  const bread = /bread|toast|sandwich|bruschetta/i.test(title);
  return (
    <Svg width={size * 1.44} height={size} viewBox="0 0 200 140">
      <Ellipse
        cx={102}
        cy={111}
        rx={71}
        ry={11}
        fill="#D49658"
        opacity={0.22}
      />
      <G
        stroke={ink}
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path
          d="M16 94Q97 106 183 93Q176 114 101 115Q25 115 16 94Z"
          fill="#F6E6BF"
        />
        <Ellipse cx={100} cy={92} rx={83} ry={15} fill="#FFFAEB" />
        {bread ? (
          <G transform="rotate(-12 96 75)">
            <Path
              fill="#B86131"
              d="M60 54Q43 26 78 22L116 24Q150 31 136 55L133 91Q101 101 55 88Z"
            />
            <Path
              fill="#FFCF77"
              d="M63 48Q49 26 91 28Q135 26 129 49L124 85L60 81Z"
            />
            <Path
              fill="#D57739"
              d="M55 70Q47 56 72 50Q127 44 151 66L149 75L124 99Q100 104 45 86Z"
            />
            <Path
              fill="#FBB655"
              d="M51 79L63 66Q54 57 79 54Q133 51 144 67L119 93Z"
            />
            <Path
              d="M84 65L78 70M114 78L108 83M126 65L123 69M70 77L66 80"
              stroke="#BF652C"
            />
            <Path d="M99 57L121 64L114 76L90 71Z" fill="#FFF2AA" />
            <Path d="M90 71L90 76L114 82L121 70V64L114 76Z" fill="#E8A531" />
          </G>
        ) : (
          <G>
            <Path fill="#FCE7A3" d="M44 60Q53 26 80 43Q122 14 143 49L159 62Z" />
            <Path
              fill="#7DA66A"
              d="M91 55Q57 45 63 20Q82 20 94 48Q106 15 133 20Q130 45 91 55Z"
            />
            <Circle cx={62} cy={50} r={11} fill={red} />
            <Circle cx={126} cy={48} r={9} fill={red} />
            <Path
              fill="#D0603C"
              d="M36 56Q102 64 164 56Q151 102 103 103Q49 104 36 56Z"
            />
            <Path d="M44 68Q99 74 156 67" stroke="#FFEDC1" strokeWidth={5} />
          </G>
        )}
        <Path
          d="M29 45L20 39M39 37L36 26M157 40L167 29M169 52L180 48"
          stroke={red}
          strokeWidth={3}
        />
      </G>
    </Svg>
  );
}
export function FoodIcon({ name }: { name: string }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 32 32">
      <G
        stroke="#513A23"
        strokeWidth={1.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {name === "Chicken" ? (
          <>
            <Path
              fill="#FFFAE2"
              d="M11 19L6 22Q0 21 2 26L5 27Q6 33 10 29L10 26L15 21Z"
            />
            <Path fill="#ECA668" d="M9 20Q8 10 18 5Q30 2 30 14Q29 24 13 24Z" />
            <Path
              fill="none"
              stroke="#FFF0BA"
              strokeWidth={2.3}
              d="M14 15Q15 10 21 9"
            />
          </>
        ) : name === "Oil" || name === "Milk" || name === "Stock" ? (
          <>
            <Path
              d="M13 7L13 12Q7 15 9 27Q12 31 23 28L23 16L19 12L19 7Z"
              fill={name === "Milk" ? "#FFFDF1" : "#F3B949"}
            />
            <Path d="M12 3H20V8H12Z" fill="#B04A2C" />
            <Path d="M9 18H23V25H9Z" fill="#FFF3CE" />
            <Path d="M14 23Q13 19 19 20Q18 24 14 23Z" fill="#577642" />
          </>
        ) : name === "Spinach" ? (
          <Path
            fill="#86A656"
            d="M7 27Q-2 5 14 12Q16 -1 25 4Q33 11 22 16Q31 26 7 27L21 11Z"
          />
        ) : name === "Lemon" ? (
          <Path
            fill="#FFD451"
            d="M5 23Q2 9 19 6Q27 0 26 9Q31 22 13 26Q3 32 5 23Z"
          />
        ) : name === "Onion" || name === "Garlic" ? (
          <>
            <Path
              fill="#F5D7A0"
              d="M15 3C14 11 4 9 4 20C4 32 28 31 28 20C28 11 17 10 15 3Z"
            />
            <Path fill="none" d="M15 8Q5 23 16 28Q26 21 15 8Z" />
          </>
        ) : (
          <>
            <Path fill="#FFFBDE" d="M3 16Q6 6 12 9Q19 2 24 10L29 16Z" />
            <Path fill="#D76C43" d="M2 16L30 16Q28 28 16 28Q4 28 2 16Z" />
            <Path stroke="#FFE8B7" d="M7 20H25" />
          </>
        )}
      </G>
    </Svg>
  );
}
export function Basil() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 156 144">
      <G
        stroke="#375938"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M56 116Q59 67 9 38Q-4 92 56 116Z" fill="#92AC5A" />
        <Path d="M61 99Q22 64 53 6Q94 49 61 99Z" fill="#689048" />
        <Path d="M69 91Q59 48 103 29Q110 75 69 91Z" fill="#B0BF65" />
        <Path d="M72 118Q86 73 139 78Q125 118 72 118Z" fill="#75974A" />
        <Path
          d="M68 143Q60 92 55 33M63 115L23 63M62 105L92 46M66 124L118 89"
          fill="none"
        />
      </G>
    </Svg>
  );
}
