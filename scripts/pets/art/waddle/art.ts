import type TPetDefinition from "@/modules/pets/species/TPetDefinition";
import type TKind from "@/modules/pets/model/TKind";

import shadow from "../shadow.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import body from "./body.ts";
import head from "./head.ts";
import props from "./props.ts";

/**
 * 小鸭的层叠飞羽、小鸡的短圆翅和企鹅的流线鳍肢。
 * @param anatomy 造型模板。
 * @param rig 收集图层的图集。
 * @param rig.add 顺序添加图层的方法。
 * @param side 翅膀所在一侧。
 * @returns {void} 无返回值。
 */
function wing(anatomy: TKind<"waddle">, {
  add
}: IArt, side: string): void {
  const box: TBox = [
    -25,
    -15,
    58,
    97
  ];

  const penguin = anatomy === "penguin";

  const d = anatomy === "duck"
    ? "M-12 3 C1 -18 26 -3 26 32 Q28 49 19 48 Q18 63 10 58 Q4 74 -4 65 Q-10 74 -16 63 Q-28 42 -12 3"
    : (penguin ? "M-13 3 C7 -22 24 4 19 39 C17 74 0 88 -11 71 C-22 51 -22 21 -13 3"
      : "M-14 5 Q-4 -11 13 0 Q27 10 25 27 Q25 34 19 35 Q21 44 14 44 Q10 58 1 50 Q-11 58 -17 46 Q-24 23 -14 5");

  add(`Tip_Wing${side}`, box, `<path d="${d}" fill="url(#tip)"/>`);
  const cover = anatomy === "chick" ? "M-14 6 Q-4 -11 13 0 Q23 6 23 23 Q22 28 16 25 Q13 33 7 27 Q-2 35 -5 29 Q-11 37 -18 30 Q-20 16 -14 6" : "M-12 3 C1 -18 23 -2 25 29 Q22 35 17 30 Q14 38 8 34 Q4 42 -2 37 Q-11 47 -20 41 Q-20 19 -12 3";

  if (!penguin) {
    add(`Base_Cover${side}`, box, `<path d="${cover}" fill="url(#base)"/>`);
  }

  const striae = penguin
    ? "<path d=\"M8 7 Q26 32 0 73 Q18 34 8 7\" fill=\"#a8beda\" opacity=\".41\"/><path d=\"M-12 21Q-16 50 -7 62\" fill=\"none\" stroke=\"#91b3eb\" stroke-width=\"2\" opacity=\".3\"/>"
    : `<path d="${cover}" fill="url(#gloss)" opacity=".48"/>
      <path d="${anatomy === "duck" ? "M-4 65 Q-1 51 -2 45 M10 58 Q12 47 9 41 M19 48 L17 39" : "M1 50 L0 38 M14 44 L10 36 M19 35 L17 31"}" stroke="#875030" stroke-width="1.65" opacity=".72" fill="none"/>
      <path d="M-9 13 Q-3 17 1 11 Q6 18 14 10 Q12 19 4 17 Q-3 22 -9 13 M-15 21 Q-10 25 -4 22 Q-11 30 -15 21 M4 21 Q9 25 18 21 Q9 31 4 21" fill="#fffce4" opacity=".8"/>`;

  add(`Quill${side}`, box, `<path d="${d}" fill="url(#shade)" stroke="#4b3236" stroke-width="3"/>
    <path d="M-9 3Q5 -10 16 12" fill="none" stroke="url(#rim)" stroke-width="3" opacity=".8"/>${striae}`);
}

/**
 * 从后向前绘制小鸭的浅水、企鹅的冰面，避免压住蹼趾。
 * @param play 玩耍模板。
 * @param rig 图集。
 * @returns {void} 无返回值。
 */
function terrain(play: TKind<"waddle">, rig: IArt): void {
  if (play === "duck") {
    rig.add("Pond", [
      -114,
      -13,
      228,
      26
    ], `<path d="M-101 1 C-90 -12 -68 -4 -53 -8 Q-20 -13 7 -9 C33 -6 37 -11 67 -6 C110 -6 117 7 76 6 Q41 13 3 9 C-43 6 -104 15 -101 1Z" fill="#7edbe4" stroke="#5096be" stroke-width="1.75"/>
      <path d="M-91 1Q-81 -3 -66 -1 M-33 5Q-24 6 -7 5 M11 3Q34 6 49 3 M79 -1l12 2" stroke="white" stroke-width="2.5" fill="none"/>`);
  } else if (play === "penguin") {
    rig.add("Ice", [
      -123,
      -14,
      246,
      29
    ], `<path d="M-118 -1 L-88 -8 L49 -10 L91 -7 L117 -2 L104 6 L56 10 L-84 8 L-119 3Z" fill="#87c5ec" stroke="#5374a7" stroke-width="1.7"/>
      <path d="M-117 -1 L-88 -8 L49 -10 L91 -7 L116 -2 L74 3 L-83 4Z" fill="#d9f9ff"/>
      <path d="M-91 1l33 -3 M-56 2l20 -2 M24 1l26 -2 M59 1l24 -3" stroke="white" stroke-width="2.5"/>`);
  }
}

/**
 * 让浅水、冰面托住脚趾，鸟喙越过食盘前沿。
 * @param rig 图层收集器。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt, pet: TPetDefinition<"waddle">): void {
  const {
    anatomy, motion
  } = pet;

  shadow(rig.add, "Shadow", 108, 13, 4, 2);
  terrain(motion.play, rig);
  body(anatomy, rig);
  wing(anatomy, rig, "R");
  wing(anatomy, rig, "L");
  head(anatomy, rig);
  props(rig, pet);
}
