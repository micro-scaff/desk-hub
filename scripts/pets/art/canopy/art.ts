import type TPetDefinition from "@/modules/pets/species/TPetDefinition";
import type TKind from "@/modules/pets/model/TKind";

import body from "../small/body.ts";
import face from "../small/face.ts";
import fur from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import head from "./head.ts";
import props from "./props.ts";

function membrane(rig: IArt): void {
  const web = "M0 0L98 0 Q79 52 98 100L0 100Z";

  const box: TBox = [
    -4,
    -4,
    108,
    108
  ];

  for (const side of [
    "L",
    "R"
  ]) {
    rig.add(`Belly_Web${side}`, box, `<path d="${web}" fill="url(#belly)"/>`);
    rig.add(`WebLight${side}`, box, `<path d="${web}" stroke="#68404b" stroke-width="3.6" fill="url(#shade)"/>
      <path d="M82 8Q62 51 85 94L65 80L68 89Q46 68 54 53L48 58Q57 31 82 8" fill="#fff9e5" opacity=".47"/>
      <path d="M90 4Q73 55 90 96 M84 11Q62 40 61 51" fill="none" stroke="#b17472" stroke-width="2.2" opacity=".66"/>`);
  }
}

/**
 * 尾根位于髋后方。分离尾尖、底毛与绒毛高光，使回摆时毛流和颜色一起变形。
 * @param anatomy 造型模板。
 * @param rig 图集收集器。
 * @returns {void} 无返回值。
 */
function tail(anatomy: TKind<"canopy">, rig: IArt): void {
  const {
    add
  } = rig;

  const glider = anatomy === "sugar-glider";

  const box: TBox = glider ? [
    -130,
    -96,
    128,
    134
  ] : [
    -141,
    -173,
    136,
    214
  ];

  const edge = glider ?
    "M-11 18 Q-68 44 -102 13C-122 -6 -125 -38 -116 -67L-114 -64Q-109 -93 -89 -88Q-72 -81 -84 -54L-82 -57C-99 -5 -75 7 -19 -7Z" :
    "M-16 26Q-59 39 -99 15L-96 22Q-124 5 -126 -30L-131 -24Q-141 -52 -127 -81L-135 -75Q-131 -110 -105 -132L-114 -130Q-89 -159 -64 -157L-73 -161Q-45 -168 -23 -149C-5 -132 -13 -98 -37 -92L-34 -99L-56 -88L-54 -96Q-79 -87 -77 -71L-72 -78 Q-83 -40 -23 -21Z";

  const cap = glider ?
    "M-120 -41L-116 -66L-113 -62Q-107 -91 -89 -87Q-73 -80 -84 -54L-82 -56Q-88 -42 -87 -25L-97 -33L-101 -25L-110 -35L-115 -30Z" :
    "M-131 -86Q-120 -116 -102 -132L-110 -130Q-87 -158 -61 -156L-68 -161Q-45 -166 -24 -148C-6 -131 -13 -99 -36 -93L-33 -101L-54 -90L-53 -98Q-70 -94 -79 -78Q-80 -87 -72 -103L-92 -85L-87 -100Q-100 -96 -111 -79L-106 -96L-126 -70L-121 -90Z";

  const highlights = glider ?
    "M-113 -52Q-103 -87 -90 -78Q-103 -76 -113 -52 M-110 -26Q-104 -2 -82 7Q-107 3 -110 -26 M-72 17Q-49 24 -24 11Q-50 31 -72 17" :
    "M-126 -92Q-110 -114 -103 -119L-107 -110Q-93 -115 -86 -130L-89 -123Q-64 -151 -41 -144Q-59 -155 -85 -139L-76 -146Q-111 -130 -126 -92 M-121 -49Q-125 -12 -99 5L-101 -2Q-86 13 -71 13Q-92 2 -97 -20L-99 -12Q-114 -23 -121 -49 M-85 -59Q-78 -34 -54 -26Q-84 -28 -85 -59";

  const strokes = glider ?
    "M-108 -32Q-105 -14 -89 -1 M-87 13Q-61 24 -47 16 M-100 -16L-96 -9 M-115 -39L-114 -51" :
    "M-115 -47Q-111 -87 -83 -106M-105 -40Q-108 -59 -90 -84 M-92 -46Q-81 -22 -69 -20 M-102 -33Q-89 -4 -69 0M-54 -110Q-38 -112 -32 -124";

  add("Base_Tail", box, `<path d="${edge}" fill="url(#base)"/>`);
  add("Tip_Cap", box, `<path d="${cap}" fill="url(#tip)"/>`);
  add("TailLight", box, `<path d="${edge}" fill="url(#shade)" stroke="#60303a" stroke-width="3.4"/>
    <path d="${edge}" fill="url(#velvet)" opacity=".55"/><path d="${highlights}" fill="#fff4db" opacity=".72"/>
    <path d="${strokes}" fill="none" stroke="#703038" stroke-width="3.2" opacity=".27"/>
    <path d="${strokes}" fill="none" stroke="#fffce5" stroke-width="1.8" opacity=".7" transform="translate(4 0)"/>
    ${fur("tailFan", edge, box, (x, y) => {
    return Math.atan2(-x - 52, y + (glider ? 29 : 67));
  })}`);
}

/**
 * 依遮挡顺序组合树栖小宠，共用足底、胸腹和口鼻的细节素材。
 * @param rig 图层收集器。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt, pet: TPetDefinition<"canopy">): void {
  const {
    anatomy, motion
  } = pet;

  const glider = anatomy === "sugar-glider";

  rig.add("Shadow", [
    10,
    216,
    236,
    40
  ], "<ellipse cx=\"128\" cy=\"237\" rx=\"114\" ry=\"16\" fill=\"url(#shadow)\"/>");
  tail(anatomy, rig);

  if (glider) {
    membrane(rig);
  }

  body(rig, glider ? "rabbit" : "chinchilla", glider ? "chinchilla" : "guinea-pig", () => {
    head(anatomy, rig);
    face(glider ? "chinchilla" : "hamster", rig);
    props(rig, motion);
  });
}
