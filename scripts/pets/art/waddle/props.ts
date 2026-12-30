import type TPetDefinition from "@/modules/pets/species/TPetDefinition";
import type TKind from "@/modules/pets/model/TKind";

import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 鸭的宽扁喙、小鸡和企鹅短尖喙，喙缝与口腔分两层独立闭合。
 * @param anatomy 造型模板。
 * @param rig 图集。
 * @param rig.add 顺序添加图层的方法。
 * @returns {void} 无返回值。
 */
function bill(anatomy: TKind<"waddle">, {
  add
}: IArt): void {
  const duck = anatomy === "duck";

  const box: TBox = [
    -28,
    -12,
    56,
    49
  ];

  const top = duck
    ? "M-23 6 Q-23 2 -15 3 Q-11 3 -8 0 Q0 -7 8 0 Q12 3 17 3 Q25 2 23 8 Q19 16 3 16 Q-18 17 -23 6Z"
    : (anatomy === "chick" ? "M-14 6 Q-1 -8 14 6 Q7 11 0 16 Q-9 11 -14 6Z"
      : "M-16 6 Q-2 -6 16 6 Q10 13 0 16 Q-11 13 -16 6Z");

  const bottom = duck ? "M-20 8 Q0 3 20 8 C16 34 -15 34 -20 8" : "M-13 6 Q0 2 13 6 Q4 24 0 25 Q-8 20 -13 6";

  add("Gape", box, `<path d="${bottom}" fill="#733036" stroke="#5f3430" stroke-width="2.7"/>
    <path d="${duck ? "M-15 19 Q0 9 15 19 Q2 33 -15 19" : "M-7 16 Q0 10 7 16 L0 23Z"}" fill="url(#pink)"/>`);
  const jaw = duck ? "M-19 14 Q0 25 19 14 Q14 27 1 28 Q-16 27 -19 14Z" : "M-10 13 Q0 23 10 13 Q6 22 0 25 Q-7 22 -10 13Z";

  add("Nose_Jaw", box, `<path d="${jaw}" fill="url(#nose)"/>`);
  add("Jaw", box, `<path d="${jaw}" stroke="#632e26" stroke-width="2" fill="#b54126" opacity=".59"/>`);
  add("Nose_Bill", box, `<path d="${top}" fill="url(#nose)"/>`);
  add("Bill", box, `<path d="${top}" fill="url(#shade)" stroke="#64352c" stroke-width="2.55"/>
    <path d="${duck ? "M-17 11 Q-6 14 11 10 L18 10 Q11 18 -17 11" : "M-8 8 L10 6 L0 14Z"}" fill="#d25621" opacity=".39"/>
    <path d="M-8 4 Q-5 0 1 0" stroke="#ffedb0" stroke-width="2.5" fill="none"/>
    ${duck ? "<path d=\"M-5 6l1 -1 M5 6L4 5\" stroke=\"#924523\" stroke-width=\"2.2\"/><path d=\"M-19 7h5\" stroke=\"#ffeda2\" stroke-width=\"2.4\"/>" : ""}`);
}

const fish = `<path d="M-14 0 Q-8 -8 5 -4 L12 -7 L10 -1 L12 6 L5 3 Q-8 9 -14 0Z" fill="#82cee6" stroke="#395677" stroke-width="1.5"/>
  <path d="M-11 1 Q-4 2 5 -1 Q-4 6 -11 1" fill="#fffdea"/><circle cx="-8" cy="-1" r="1.55" fill="#333147"/>
  <path d="M-4 -3 Q-2 -1 -4 2 M1 -3 Q3 -1 1 1" stroke="#4188b9" stroke-width="1.4" fill="none"/>`;

const corn = "<path d=\"M-6 0Q-5 -5 3 -5Q8 -3 6 2Q1 6 -4 4Z\" fill=\"#ffcd49\" stroke=\"#a04f2e\" stroke-width=\"1.7\"/><path d=\"M-3 -1L1 -2\" stroke=\"#ffffc3\" stroke-width=\"2\"/>";

const grain = "<ellipse rx=\"5\" ry=\"3\" fill=\"#ffdc90\" stroke=\"#ae572e\" stroke-width=\"1.5\"/><path d=\"M-3 1L3 -1\" stroke=\"#ea953c\" stroke-width=\"1.6\"/>";

function dish(rig: IArt, anatomy: TKind<"waddle">, feed: TKind<"waddle">): void {
  const food = {
    duck: corn,
    chick: grain,
    penguin: fish
  }[feed];

  const seeds = Array.from({
    length: 11
  }, (_unused, i) => {
    const x = i < 6 ? -27 + i * 11 : -22 + (i - 6) * 11;

    const y = i < 6 ? 1 + Math.cos(i * 5) * 2 : -4;

    return `<g transform="translate(${x} ${y}) rotate(${i % 2 ? -24 : 31})">${food}</g>`;
  }).join("");

  const dishes = {
    duck: `<path d="M-45 0Q-44 24 0 24Q42 24 45 0Z" fill="#4ac596" stroke="#51343d" stroke-width="2.5"/>
       <path d="M-39 10Q-23 16 -14 10Q0 21 15 10Q27 17 39 10" stroke="#baf696" fill="none" stroke-width="3"/>
       <ellipse rx="45" ry="9" fill="#fffacd" stroke="#57343c" stroke-width="2.6"/><ellipse rx="40" ry="6.6" fill="#5bcce0"/>${seeds}
       <path d="M-34 2Q-27 8 -18 3 T1 3 T20 3T35 2" fill="none" stroke="#f6ffff" stroke-width="2.4"/>`,
    chick: `<ellipse rx="47" ry="10" cy="11" fill="#f08653" stroke="#7e4834" stroke-width="2.6"/><ellipse rx="46" ry="10" cy="7" fill="#fff3bc" stroke="#704537" stroke-width="2.1"/><g transform="translate(0 5)">${seeds}</g><g transform="translate(-37 5)">${grain}</g><g transform="translate(38 5)">${grain}</g>`,
    penguin: `<path d="M-46 4 L-33 -6 L26 -9 L45 -2 L40 13 L19 20 L-34 19Z" fill="#81caef" stroke="#385581" stroke-width="2.6"/>
      <path d="M-44 4L-32 -6L26 -9L44 -1L21 10L-26 10Z" fill="#f3fcff"/><path d="M-25 12v4M25 11v5M-38 8l5 7" stroke="white" stroke-width="2.1"/>
      <g transform="translate(-17 1) rotate(10)">${fish}</g><g transform="translate(14 1) rotate(-12)">${fish}</g><g transform="translate(0 -6)">${fish}</g>`
  };

  rig.add("Treat", [
    -56,
    -22,
    112,
    55
  ], `<ellipse rx="54" ry="9" cy="21" fill="url(#shadow)"/>${dishes[feed]}`);
  bill(anatomy, rig);
  rig.add("Bite", [
    -17,
    -12,
    34,
    24
  ], food);
}

/**
 * 鸟喙随头部造型，衔起的食物与盘中相同。
 * @param rig 图层收集器。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function props(rig: IArt, pet: TPetDefinition<"waddle">): void {
  dish(rig, pet.anatomy, pet.motion.feed);
  const {
    play
  } = pet.motion;

  if (play === "duck") {
    rig.add("Bubble", [
      -24,
      -24,
      48,
      48
    ], `<linearGradient id="film" x2=".3" y2="1"><stop stop-color="#ffffff"/><stop offset=".27" stop-color="#8ae4ff"/><stop offset=".67" stop-color="#769ce8"/><stop offset="1" stop-color="#efadf9"/></linearGradient>
      <circle r="19" stroke="#4683bd" stroke-width="2.3" fill="url(#film)" fill-opacity=".61"/>
      <path d="M-15 5Q-3 24 15 5Q3 15 -15 5" fill="#ffcdea"/>
      <path d="M-14 -6Q-11 -13 -3 -14" fill="none" stroke="#fff" stroke-width="4"/>
      <circle cx="7" cy="-11" r="2.2" fill="#fff"/><path d="M7 5l2 4 4 1-4 1-2 4-1-4-4-1 4-1Z" fill="#ffffe8"/>`);
    rig.add("Spray", [
      -30,
      -30,
      60,
      60
    ], "<path d=\"M-14 -17 Q-27 -21 -21 -25 Q-15 -27 -14 -17 M15 -14 Q19 -26 24 -21 Q27 -16 15 -14 M18 10 Q28 12 25 17 Q20 21 18 10 M-13 16 Q-16 26 -22 21 Q-24 15 -13 16\" stroke=\"#477eb7\" stroke-width=\"1.8\" fill=\"#95edff\"/><circle cx=\"9\" cy=\"-23\" r=\"3\" fill=\"#6fc7ff\"/><path d=\"M-21 -3h6 M3 14v7\" stroke=\"#4bc8ff\" stroke-width=\"3\"/>");
  } else if (play === "chick") {
    rig.add("Butterfly", [
      -24,
      -20,
      48,
      40
    ], `<path d="M0 2 C-24 -30 -26 -1 -14 2 Q-20 16 -8 14 Q-2 13 0 5 Q6 19 13 13 Q19 9 14 2 C25 -5 18 -28 0 2Z" fill="#ef7eb1" stroke="#773454" stroke-width="2.5"/>
      <path d="M-4 1 Q-15 -12 -16 -7 Q-18 0 -4 1 M4 1 Q14 -11 16 -7 Q17 1 4 1 M-5 4 Q-16 3 -11 10 Q-8 12 -5 4 M5 4 Q13 4 11 10 Q8 12 5 4" fill="#ffe79c"/>
      <ellipse cy="3" rx="2.8" ry="8" fill="#6a345e"/><path d="M0 1Q0 -9 -5 -11 M0 1Q0 -10 5 -11" stroke="#563058" fill="none" stroke-width="1.7"/>`);
  } else {
    rig.add("Snowball", [
      -24,
      -25,
      48,
      50
    ], `<path d="M-19 -6 Q-17 -17 -10 -17 Q-5 -22 4 -19 Q14 -19 16 -10 Q22 -4 19 6 Q18 15 10 17 Q5 23 -4 20 Q-13 20 -16 13 Q-23 7 -19 -6Z" fill="#e4fbff" stroke="#4572b0" stroke-width="2.6"/>
      <path d="M-18 5 Q5 19 18 -3 Q19 15 3 19 Q-13 21 -18 5" fill="#91cdf7"/><path d="M-13 -6L-8 -11 M5 -12H7 M-2 -1L-6 3" stroke="#fff" stroke-width="4"/>
      <path d="M12 1l-3 3M-12 6l2 2" stroke="#8ac6f7" stroke-width="3"/>`);
    rig.add("Powder", [
      -24,
      -22,
      48,
      44
    ], "<path d=\"M-18 -3l-4 -7M-6 -11l-1 -6M15 -10l3 -5\" stroke=\"#67b6ec\" stroke-width=\"3\"/><circle r=\"3\" fill=\"#b4e8fc\" stroke=\"#4a89c1\" stroke-width=\"1.5\" cx=\"10\" cy=\"3\"/>");
  }
}
