import { Image as ExpoImage } from "expo-image";
import { useId } from "react";
import Svg, { ClipPath, Defs, Image, Circle } from "react-native-svg";

const discover = require("@/assets/redesign/poses/mobile-v2-discover.png");
const planning = require("@/assets/redesign/poses/mobile-v2-plan.png");
const cooking = require("@/assets/redesign/poses/mobile-v2-cook.png");
const portraits = require("@/assets/redesign/poses/ermajean-avatar.png");
const illustrations = {
  welcome: require("@/assets/redesign/poses/welcome.webp"),
  kitchen: require("@/assets/redesign/poses/kitchen.webp"),
  cook: require("@/assets/redesign/poses/cook.webp"),
  plan: require("@/assets/redesign/poses/plan.webp"),
  profile: require("@/assets/redesign/poses/profile.webp"),
};
const faces = {
  ready: [portraits, 785, 340, 137],
  thinking: [portraits, 1075, 340, 137],
  proud: [portraits, 1364, 340, 137],
  ingredients: [discover, 1140, 362, 58],
  shopping: [planning, 614, 326, 43],
  tip: [cooking, 624, 750, 44],
} as const;
export function Expression({
  pose,
  size,
}: {
  pose: keyof typeof faces;
  size: number;
}) {
  const key = "face" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [sheet, x, y, r] = faces[pose];
  return (
    <Svg
      width={size}
      height={size}
      viewBox={[x - r, y - r, r * 2, r * 2].join(" ")}
      accessible={false}
    >
      <Defs>
        <ClipPath id={key}>
          <Circle cx={x} cy={y} r={r} />
        </ClipPath>
      </Defs>
      <Image
        href={sheet}
        width={1536}
        height={1024}
        clipPath={"url(#" + key + ")"}
      />
    </Svg>
  );
}
export function ErmaJean({ pose }: { pose: keyof typeof illustrations }) {
  return (
    <ExpoImage
      source={illustrations[pose]}
      accessible={false}
      contentFit="contain"
      contentPosition="bottom"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
