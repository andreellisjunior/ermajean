import { Image } from "expo-image";

const illustrations = {
  welcome: require("@/assets/redesign/poses/welcome.webp"),
  kitchen: require("@/assets/redesign/poses/kitchen.webp"),
  cook: require("@/assets/redesign/poses/cook.webp"),
  plan: require("@/assets/redesign/poses/plan.webp"),
  profile: require("@/assets/redesign/poses/profile.webp"),
};
const faces = {
  ready: require("@/assets/redesign/poses/ready.webp"),
  thinking: require("@/assets/redesign/poses/thinking.webp"),
  proud: require("@/assets/redesign/poses/proud.webp"),
  ingredients: require("@/assets/redesign/poses/ingredients.webp"),
  shopping: require("@/assets/redesign/poses/shopping.webp"),
  tip: require("@/assets/redesign/poses/tip.webp"),
};

export function Expression({
  pose,
  size,
}: {
  pose: keyof typeof faces;
  size: number;
}) {
  return (
    <Image
      source={faces[pose]}
      accessible={false}
      contentFit="cover"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  );
}

export function ErmaJean({ pose }: { pose: keyof typeof illustrations }) {
  return (
    <Image
      source={illustrations[pose]}
      accessible={false}
      contentFit="contain"
      contentPosition="bottom"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
