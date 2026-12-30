import type TPetDefinition from "@/modules/pets/species/TPetDefinition";
import type TKind from "@/modules/pets/model/TKind";

import fur from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import face from "./face.ts";
import head from "./head.ts";
import leg from "./leg.ts";
import props from "./props.ts";

const tails: Record<TKind<"forest">, string> = {
  fox: "M-10 1 Q-24 18 -25 38 L-29 31 Q-35 49 -30 65 L-36 60 Q-39 87 -24 104 L-27 104 Q-15 123 0 136 Q13 121 28 110 L22 109 Q41 95 35 69 L31 74 Q34 39 21 22 L21 29 L10 1Z",
  ferret: "M-8 0 Q-17 27 -16 69 Q-13 129 -2 132 Q13 135 16 64 Q17 22 8 0Z",
  "red-panda": "M-12 0 Q-27 19 -25 56 Q-31 129 0 135 Q32 133 25 60 Q26 22 12 0Z"
};

/**
 * 将尾纹与毛流裁入同一轮廓。侧卧的尾巴单独覆盖面颊和下巴。
 * @param anatomy 造型模板。
 * @param rig 绘制接口。
 * @param rig.add 新增一层原画。
 * @param name 当前使用的遮挡层。
 * @returns {void} 无返回值。
 */
function tail(anatomy: TKind<"forest">, {
  add
}: IArt, name: string): void {
  const d = tails[anatomy];

  const box: TBox = [
    -40,
    -4,
    80,
    145
  ];

  const tip = anatomy === "red-panda" ? [
    19,
    50,
    81,
    112
  ].map(y => {
    return `M-35 ${y} Q0 ${y + 11} 35 ${y} v${y === 112 ? 30 : 16} Q0 ${y + 27} -35 ${y + 16}Z`;
  }).join("") : (anatomy === "fox" ? "M-40 73 L-17 89 L-11 76 L6 94 L13 81 L22 91 L40 73 V140 H-40Z" : "M-20 70 L-8 83 L-4 77 L5 86 L20 72 V138 H-20Z");

  add(`Base_${name}`, box, `<path d="${d}" fill="url(#base)"/>`);
  add(`Tip_${name}`, box, `<clipPath id="${name}"><path d="${d}"/></clipPath><path d="${tip}" clip-path="url(#${name})" fill="url(#tip)"/>`);
  add(`Shine${name}`, box, `<path d="${d}" stroke="#583037" stroke-width="3.3" fill="url(#gloss)"/>
   <path d="${d}" stroke="url(#rim)" transform="scale(.9 .964)" stroke-width="2" fill="none"/>
   ${fur(`brush${name}`, d, box, x => {
    return 1.57 - x * .017;
  })}`);
}

/**
 * 绘制躯干及胸毛，保留腹下向后腿延伸的曲线。
 * @param anatomy 造型模板。
 * @param rig 绘制接口。
 * @param rig.add 添加一层原画。
 * @returns {void} 无返回值。
 */
function body(anatomy: TKind<"forest">, {
  add
}: IArt): void {
  const panda = anatomy === "red-panda";

  const box: TBox = [
    -76,
    -64,
    152,
    123
  ];

  const shape = "M-65 2 Q-61 -54 0 -57 Q58 -58 65 -7 L69 4 L66 2 Q74 34 46 44 C20 56 -24 58 -49 43 Q-72 31 -65 2Z";

  add("Base_Body", box, `<path d="${shape}" fill="url(#base)"/>`);
  add("Belly_Body", box, `<path d="${panda ? "M-62 -12 L-51 -7 Q-17 -38 25 -27 L24 -30 Q53 -28 61 -10 C82 71 -86 76 -62 -12" : "M-39 22 Q-45 -21 -1 -19 Q43 -21 40 22 Q39 51 0 50 Q-32 49 -39 22"}" fill="url(#belly)"/>`);
  add("Fur", box, `<path d="${shape}" fill="url(#velvet)" stroke="#593436" stroke-width="3"/>
 <path d="${shape}" stroke="url(#rim)" transform="scale(.95 .93)" stroke-width="2.2" fill="none"/>
 ${fur("back", shape, box, (x, y) => {
    return Math.atan2(y + 36, x * .72);
  })}`);
  const bib = panda ? "M-38 0 Q0 -17 38 0 L30 19 L23 16 Q18 24 6 25 L10 29 Q-7 26 -22 16 L-21 22Z" : "M-42 -8 Q2 -28 42 -8 L47 16 L40 13 Q45 28 32 36 L33 32 Q24 44 6 47 L13 51 Q-3 50 -17 42 L-14 47 Q-38 35 -36 28 L-44 31 Q-38 22 -43 11 L-46 16Z";

  const bibBox: TBox = [
    -50,
    -22,
    100,
    78
  ];

  add("Chest_Bib", bibBox, `<path d="${bib}" fill="url(#chest)"/>`);
  add("Ruff", bibBox, `<path d="${bib}" fill="url(#ruff)"/>
 <path d="M-24 6 Q6 18 22 5 Q19 14 7 14 L12 17 Q-10 17 -24 6" fill="#fff9d9" opacity=".64"/>
 ${fur("collar", bib, bibBox, x => {
    return 1.4 - x * .025;
  })}`);
}

/**
 * 侧卧时尾巴卷到身前，掌心搭在最上方。纸袋背面始终在头后。
 * @param rig 图层收集器。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt, pet: TPetDefinition<"forest">): void {
  const {
    anatomy, motion
  } = pet;

  rig.add("Shadow", [
    10,
    216,
    236,
    40
  ], "<ellipse cx=\"128\" cy=\"237\" rx=\"114\" ry=\"16\" fill=\"url(#shadow)\"/>");
  tail(anatomy, rig, "Tail");
  leg(anatomy, rig, "HR", "far");
  leg(anatomy, rig, "FR", "far");
  body(anatomy, rig);

  for (const id of [
    "HR",
    "HL",
    "FR",
    "FL"
  ]) {
    leg(anatomy, rig, id, "arm");

    if (id.startsWith("H")) {
      leg(anatomy, rig, id, "foot");
    }
  }

  if (motion.play === "ferret") {
    rig.add("BagBack", [
      -89,
      -29,
      178,
      57
    ], "<path d=\"M-84 -4L-60 -23H61L84 -3L72 25H-72Z\" stroke=\"#713e35\" stroke-width=\"3\" fill=\"#895139\"/>");
  }

  head(anatomy, rig);
  face(anatomy, rig);
  tail(anatomy, rig, "Wrap");
  props(rig, motion);
  leg(anatomy, rig, "FR", "foot");
  leg(anatomy, rig, "FL", "foot");
}
