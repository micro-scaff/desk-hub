import type TKind from "@/modules/pets/model/TKind";

import eyes from "../eyes.ts";
import type {
  IArt
} from "../types.ts";

const snouts: Record<TKind<"small">, string> = {
  rabbit: "M-21 18 C-21 9 -10 4 0 6 C16 3 25 14 20 23 Q12 31 0 26 Q-12 31 -19 24Z",
  hamster: "M-25 20 Q-24 6 0 7 Q24 6 25 20 Q23 30 12 28 Q1 32 -10 28 Q-25 30 -25 20",
  "guinea-pig": "M-28 20 Q-27 4 0 4 Q28 3 28 21 Q24 33 7 30 Q0 36 -8 30 Q-25 34 -28 20",
  chinchilla: "M-20 20 C-20 8 -7 5 0 7 C15 3 24 16 18 23 Q11 30 0 25 Q-19 31 -20 20"
};

/**
 * 绘制小宠颊红、口鼻、门牙和根部独立的细须。
 * @param anatomy 造型模板。
 * @param rig 原画图层收集器。
 * @returns {void} 无返回值。
 */
export default function face(anatomy: TKind<"small">, rig: IArt): void {
  const {
    add
  } = rig;

  const bunny = anatomy === "rabbit";

  const pig = anatomy === "guinea-pig";

  const chin = anatomy === "chinchilla";

  const nose = pig ? "M-9 9 Q-4 4 8 8 Q11 11 1 16 Q-8 16 -9 9" : "M-6 10 Q-8 6 -1 6 Q8 5 6 10 Q-1 18 -6 10";

  const snout = snouts[anatomy];

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Blush${side}`, [
      -25,
      -13,
      50,
      27
    ], `<ellipse rx="24" ry="12" fill="url(#blush)"/>
       <ellipse cx="2" cy="-2" rx="2.5" ry="1.3" fill="#fff7e5"/>
       <circle cx="8" cy="-4" r="1.2" fill="#fff7e5"/>
       <path d="M-6 5l2 -3 M0 6l2 -3 M6 4l2 -3" stroke="#cc5c62" stroke-width="1.2" opacity=".52"/>`);
    add(`Brow${side}`, [
      -16,
      -33,
      36,
      35
    ], `<path d="M-9 -23 Q-6 -31 10 -23 Q-3 -25 -9 -23" fill="#82493f" opacity=".75"/>
      ${bunny ? "<path d=\"M9 -13 Q17 -7 19 -14 Q20 -6 12 -5Z\" fill=\"#432431\"/>" : ""}`);
  }

  eyes(rig);
  add("Muzzle", [
    -31,
    0,
    62,
    41
  ], `<ellipse cy="24" rx="29" ry="15" fill="url(#shadow)" opacity=".42"/>
    <path d="${snout}" fill="#fff9ee"/><path d="${snout}" fill="url(#gloss)" opacity=".27"/>
    <path d="M-17 17h.1 M-13 13h.1 M-14 20h.1 M17 17h.1 M13 13h.1 M14 20h.1" stroke="#b16157" stroke-width="1.2" opacity=".56"/>`);
  add("Mouth", [
    -14,
    13,
    28,
    24
  ], `<path d="M-10 17 Q0 15 10 17 Q9 31 0 32 Q-10 30 -10 17" fill="#702f42"/>
    <path d="M-7 26 Q0 21 7 26 Q0 35 -7 26" fill="url(#pink)"/>`);
  add("Teeth", [
    -10,
    14,
    20,
    17
  ], `<path d="M-6 18 H6 L5 26 Q0 28 -5 26Z" fill="#fffdf8" stroke="#824a48" stroke-width="1.1"/>
    <path d="M0 20v6" stroke="#b97462" stroke-width=".9"/>`);
  add("Nose_Button", [
    -12,
    0,
    24,
    20
  ], `<path d="${nose}" fill="url(#nose)"/>`);
  add("NoseLight", [
    -14,
    0,
    28,
    24
  ], `<path d="${nose}" fill="url(#gloss)" stroke="#71333d" stroke-width="1.9"/>
    <ellipse cx="-1.6" cy="8.4" rx="2" ry="1.1" fill="#ffece3"/>
    ${pig ? "<path d=\"M-6 10 L-3 12 M5 10L3 12\" stroke=\"#673137\" stroke-width=\"1.9\"/>" : ""}
    <path d="M0 14v4" stroke="#5a2837" stroke-width="1.9"/>`);
  add("Smile", [
    -16,
    10,
    32,
    16
  ], "<path d=\"M-10 17 Q-6 23 0 17 Q6 23 10 17\" stroke=\"#552736\" fill=\"none\" stroke-width=\"2.4\"/>");
  const whiskers = chin ? "M26 16 Q59 4 105 11 Q54 6 26 17 M24 19 Q67 18 108 31 Q61 18 24 20 M27 23 Q54 26 92 44 Q54 25 27 24"
    : "M26 17 Q52 10 89 14 Q49 12 26 18 M27 22 Q64 22 88 32 Q59 24 27 23";

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Whisker${side}`, [
      20,
      2,
      92,
      45
    ], `<path d="${whiskers}" fill="#644047" stroke="#644047" stroke-width=".36" opacity="${bunny ? ".59" : ".82"}"/>`);
  }
}
