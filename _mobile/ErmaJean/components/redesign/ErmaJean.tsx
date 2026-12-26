import { useId } from "react";
import Svg, { ClipPath, Defs, Image, Path, Circle } from "react-native-svg";

// Original local artwork. The viewports use the boards' 1536 x 1024 coordinate
// system. The app lays out the copy, food photos and controls independently.
const discover = require("@/assets/redesign/poses/mobile-v2-discover.png");
const planning = require("@/assets/redesign/poses/mobile-v2-plan.png");
const cooking = require("@/assets/redesign/poses/mobile-v2-cook.png");
const portraits = require("@/assets/redesign/poses/ermajean-avatar.png");
const illustrations = {
  welcome: {
    sheet: discover,
    box: "230 279 260 313",
    outline:
      "M232 565L259 525Q267 514 279 511L309 500L313 490L305 468C268 437 306 396 323 438Q329 448 323 468L327 486L333 490L344 481L349 452Q332 475 327 448L331 432L326 411L324 391L329 372L322 362L332 339L329 330L338 311L352 308L356 297L382 283L416 280L454 299L457 318L465 330L461 348L481 364L453 374L452 402L444 421L441 447Q447 473 426 478L407 490L426 498L462 501L477 509L490 529V592H237L241 577Z",
  },
  kitchen: {
    sheet: discover,
    box: "791 257 176 209",
    outline:
      "M792 453L806 420Q813 404 836 403L852 396L866 385L869 367Q858 385 851 372L856 352L854 322L857 305L864 299L868 278L879 276L901 260L925 259L945 267L958 293L953 307L964 318L943 322L936 351L928 379L912 391L902 397L921 407L934 401L940 402L944 388Q933 362 954 358Q972 357 959 382L947 392L945 402L952 421L965 450L960 462L953 466H799L800 458Z",
  },
  cook: {
    sheet: cooking,
    box: "1246 152 193 223",
    outline:
      "M1247 367L1260 321Q1264 310 1290 307L1307 299L1317 292L1319 274Q1306 294 1301 275L1307 259L1300 222L1292 207L1302 182L1318 169L1338 155L1364 155L1391 169L1400 192L1397 198L1413 210L1395 218L1384 271Q1387 296 1365 291L1354 299L1378 307L1392 309L1394 299Q1389 272 1414 271Q1439 286 1401 309L1400 315L1419 319L1438 359L1431 364L1435 374H1251Z",
  },
  plan: {
    sheet: planning,
    box: "312 710 163 129",
    outline:
      "M313 837L334 813Q344 802 370 813L380 805L381 798Q365 813 370 793L374 789L366 775L366 758L362 753L367 736L379 719L398 712L418 714L430 729L430 734L450 743L436 749L436 765L429 788Q432 816 415 811L408 815L423 820L440 821L447 825L448 808Q441 787 460 780Q476 775 473 796L454 815L452 825L461 838Z",
  },
  profile: {
    sheet: planning,
    box: "1066 554 174 153",
    outline:
      "M1068 706L1075 692L1071 683L1095 657Q1101 647 1123 655L1129 653L1111 643L1093 628L1088 605L1094 583L1109 569L1126 560L1144 555L1159 558L1166 571L1186 575L1174 587L1183 610L1192 632L1201 638L1204 651L1197 663Q1213 658 1221 669L1238 697L1233 701L1237 706Z",
  },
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
  const key = "pose" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const { box, sheet, outline } = illustrations[pose];
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={box}
      preserveAspectRatio="xMidYMax meet"
      accessible={false}
    >
      <Defs>
        <ClipPath id={key}>
          <Path d={outline} />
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
