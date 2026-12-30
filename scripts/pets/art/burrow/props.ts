import type TPetDefinition from "@/modules/pets/species/TPetDefinition";

import shadow from "../shadow.ts";
import type {
  IArt
} from "../types.ts";

/**
 * 分层绘制草莓、浮果和温泉。蒸汽、涟漪和木桶分别受动作控制。
 * @param rig 图层收集器。
 * @param rig.add 依次添加图层。
 * @param motion 进食和玩耍模板。
 * @returns {void} 无返回值。
 */
export default function props({
  add
}: IArt, motion: TPetDefinition<"burrow">["motion"]): void {
  if (motion.feed === "hedgehog") {
    add("Treat", [
      -24,
      -13,
      48,
      51
    ], `<path d="M0 2 C26 -11 30 23 0 35 C-27 22 -27 -10 0 2" fill="#ff6658" stroke="#81353a" stroke-width="2.6"/>
    <path d="M-17 13 Q-1 32 18 11 Q13 26 0 33 Q-16 24 -17 13" fill="#c53843"/>
    <path d="M-17 -6 L-2 -4 L3 -11 L6 -3 L17 -5 L10 1 L11 7 L0 4 L-9 8 L-8 2Z" fill="#7eaf44" stroke="#446537" stroke-width="2"/>
    <path d="M-14 8l2 3 M0 9v3 M14 8l-2 3 M-8 17l2 3 M7 17l-2 3 M0 24v3" stroke="#fff1b5" stroke-width="2.5"/>`);
  } else {
    add("Treat", [
      -38,
      -6,
      76,
      48
    ], `<path d="M-3 -3 Q-8 3 -22 2 Q-42 2 -29 18 Q-35 34 -17 30 Q1 49 15 29 Q33 34 30 19 Q43 3 22 4 Q4 5 -3 -3" fill="#9bcd50" stroke="#47602b" stroke-width="2.4"/>
      <path d="M0 3 Q3 19 0 36 M-18 12 L1 23 L24 9 M-12 24 L0 31 L17 23" fill="none" stroke="#e6ff9a" stroke-width="3"/>`);
  }

  if (motion.play === "hedgehog") {
    add("Chestnut", [
      -24,
      -25,
      48,
      50
    ], `<path d="M-19 6 Q-20 -6 -7 -12 Q-1 -14 0 -21 Q1 -15 9 -11 Q24 -4 18 12 Q12 23 -8 19 Q-20 18 -19 6Z" fill="#bd5f32" stroke="#713126" stroke-width="2.6"/>
    <path d="M-18 9 Q0 2 18 10 Q16 20 0 19 Q-15 20 -18 9" fill="#ffc76a"/>
    <path d="M-12 0 Q-11 -6 -3 -8 Q-10 -3 -8 1 M-13 3h3" fill="#fff0b8" stroke="#ffdc85" stroke-width="1.5"/>
    <path d="M-11 12l1 2 M-5 11l1 4 M2 12l1 4 M9 12l1 2" stroke="#dd8b4b" stroke-width="2"/>`);
    shadow(add, "BallShadow", 23, 6);

    return;
  }

  add("Yuzu", [
    -24,
    -30,
    48,
    52
  ], `<path d="M0 -14 Q0 -30 18 -27 Q18 -15 0 -14" fill="#93bb38" stroke="#476337" stroke-width="2.5"/>
    <ellipse rx="20" ry="16" fill="#ffb328" stroke="#954325" stroke-width="2.8"/><ellipse rx="19" ry="15" fill="url(#shade)"/>
    <ellipse cx="-7" cy="-7" rx="6" ry="3" fill="#fff9af"/><path d="M10 6h1 M12 2h1 M5 9h1" stroke="#e48520" stroke-width="2.8"/>`);
  add("Tub", [
    -111,
    -19,
    222,
    68
  ], `<path d="M-102 0 L-91 31 C-89 51 89 51 91 31 L102 0Z" fill="#e8a662" stroke="#653333" stroke-width="3"/>
    <path d="M-102 0L-91 31 C-89 51 89 51 91 31 L102 0Z" fill="url(#velvet)"/>
    <path d="M-77 8l7 28 M-49 10l4 30 M-16 13l1 29 M16 13l-1 29 M49 10l-4 30 M77 8l-7 28" stroke="#9c562a" stroke-width="2"/>
    <path d="M-97 18 C-86 38 86 38 97 18" fill="none" stroke="#66403e" stroke-width="6"/>
    <path d="M-96 17 C-86 36 86 36 96 17" fill="none" stroke="#bba3a6" stroke-width="2"/>
    <path d="M-68 -13 C-142 -8 -107 17 0 17 C107 17 142 -8 68 -13" fill="#83dbdd" stroke="#693934" stroke-width="3"/>
    <path d="M-67 -8 C-114 -2 -103 9 0 9 C103 9 114 -2 67 -8" stroke="#fffbdc" fill="none" stroke-width="3.5"/>`);
  add("Foam", [
    -97,
    -14,
    194,
    30
  ], `<path d="M-85 2 Q-71 -11 -53 -4 T-27 -5 Q-20 -15 -11 -3 Q6 -8 24 -3 Q54 -12 80 -4" fill="none" stroke="#d8ffff" stroke-width="5"/>
    <g fill="#ebffff" stroke="#8fcedd" stroke-width="1.6"><circle cx="-49" cy="-3" r="7"/><circle cx="-34" cy="-4" r="4"/><circle cx="67" cy="-4" r="8"/></g>`);

  for (const id of [
    "L",
    "R"
  ]) {
    add(`Steam${id}`, [
      -18,
      -53,
      36,
      57
    ], "<path d=\"M-6 0 C24 -23 -23 -29 6 -48 Q-4 -33 9 -25 Q20 -7 -6 0\" fill=\"#fffbeb\" stroke=\"#b8957d\" stroke-width=\"1.1\"/>");
  }
}
