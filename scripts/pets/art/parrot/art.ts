import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import head from "./head.ts";
import wing from "./wing.ts";

function tail({
  add
}: IArt): void {
  const box: TBox = [
    -97,
    -28,
    108,
    72
  ];

  const vane = "M0 -17 C-35 -23 -49 0 -91 -5 Q-85 6 -72 8 L-90 12 Q-84 20 -64 21 L-76 26 C-57 40 -9 37 4 6Z";

  add("Tip_Tail", box, `<path d="${vane}" fill="url(#tip)"/>`);
  add("TailLines", box, `<path d="${vane}" fill="url(#shade)" stroke="#483336" stroke-width="3.1"/>
    <path d="M-72 8 Q-46 9 -19 -5 M-64 21 Q-42 22 -15 7" fill="none" stroke="#383044" stroke-width="1.9"/>
    <path d="M-75 2 Q-46 5 -25 -9 Q-55 1 -75 2 M-78 15 Q-41 13 -17 1 Q-36 17 -78 15 M-62 27 Q-31 27 -15 15 Q-30 29 -62 27" fill="#aeebf3" opacity=".62"/>
    <path d="M-33 -14 Q-50 6 -16 31 Q4 17 4 6 L1 -17Z" fill="#293145" opacity=".39"/>`);
}

function foot({
  add
}: IArt, side: string): void {
  const box: TBox = [
    -26,
    -30,
    54,
    48
  ];

  const claw = "M-9 -24 Q0 -33 10 -24 L8 -9 Q22 -9 22 4 Q22 11 14 10 Q9 18 0 12 Q-12 16 -16 11 Q-25 10 -20 0 Q-17 -7 -9 -9Z";

  add(`Paws_Toes${side}`, box, `<path d="${claw}" fill="url(#paws)"/>`);
  add(`Claws${side}`, box, `<path d="${claw}" fill="url(#shade)" stroke="#5f3833" stroke-width="2.7"/>
    <path d="M-14 11 Q-16 0 -8 -3 M0 12 Q-2 4 1 0 M14 10 Q16 3 11 -2" stroke="#9e4a34" stroke-width="1.6" fill="none"/>
    <path d="M-18 6 Q-22 8 -21 13 L-14 11 M-5 8 Q-9 9 -8 15 L-1 12 M8 9 Q5 11 6 16 L12 12" stroke="#894f36" fill="#ffdfa6" stroke-width="1.3"/>
    <path d="M-10 3l3 -2 M5 3l2 -1 M17 3l1 1" fill="none" stroke="#fff9c7" stroke-width="2.4" opacity=".7"/>`);
}

function body({
  add
}: IArt): void {
  const box: TBox = [
    -71,
    -75,
    142,
    139
  ];

  const rump = "M-63 -8 Q-62 -65 -3 -69 Q52 -69 62 -13 C73 32 40 57 0 58 Q-61 57 -63 -8";

  add("Base_Body", box, `<path d="${rump}" fill="url(#base)"/>`);
  add("Belly_Tummy", box, "<path d=\"M-45 -21 Q0 -57 46 -18 C54 29 38 55 0 56 Q-49 55 -45 -21\" fill=\"url(#belly)\"/>");
  add("Chest_Collar", [
    -56,
    -62,
    112,
    86
  ], "<path fill=\"url(#chest)\" d=\"M-50 -27 Q-46 -54 0 -56 Q45 -49 50 -31 Q53 -7 38 -2 L41 1 Q33 12 24 8 L26 13 Q15 19 10 13 L0 20 L-11 12 Q-22 15 -29 10 L-24 6 Q-43 7 -41 -3 Q-53 -6 -50 -27\"/>");
  add("BodyShine", box, `<path d="${rump}" stroke="#4b3534" stroke-width="3" fill="url(#velvet)"/>
    <path d="M-53 -19 Q-33 -45 0 -41 Q47 -49 54 -22 Q47 3 29 11 L29 7 Q19 18 0 20 Q-23 14 -26 9 L-24 13 Q-53 4 -53 -19" fill="url(#ruff)" opacity=".68"/>
    <path d="M-28 2 Q-19 8 -13 3 Q-1 15 9 4 Q17 10 30 2 Q20 14 11 9 Q-1 19 -13 8 Q-21 12 -28 2 M-31 18 Q-18 25 -14 19 Q-15 31 -31 18 M-7 26 Q3 31 10 24 Q2 36 -7 26 M18 18 Q23 23 31 16 Q27 27 18 18" fill="#fffedd" opacity=".74"/>
    ${hairs("birdFluff", rump, box, x => {
    return 1.57 - .008 * x;
  })}`);
}

function treats({
  add
}: IArt): void {
  const grain = Array.from({
    length: 14
  }, (_unused, i) => {
    const x = i < 9 ? -28 + i * 7 : -16 + (i - 9) * 8;

    const y = i < 9 ? 1 + Math.sin(i * 4) * 2 : -3 - (i % 2) * 2;

    return `<ellipse rx="4" ry="2.8" transform="translate(${x} ${y}) rotate(${i % 2 ? 24 : -20})" fill="${i % 3 ? "#ffd278" : "#ec9243"}" stroke="#ad572f" stroke-width="1.1"/>`;
  }).join("");

  add("Seeds", [
    -57,
    -15,
    114,
    54
  ], `<ellipse rx="54" ry="9" cy="29" fill="url(#shadow)"/>
    <path d="M-47 0 Q-47 32 0 32 Q47 32 47 0Z" fill="#82ccee" stroke="#593638" stroke-width="2.6"/>
    <path d="M-42 14 Q0 34 42 14 Q7 50 -42 14" fill="#31658f" opacity=".6"/>
    <ellipse rx="47" ry="8.5" stroke="#593638" stroke-width="2.6" fill="#fff8de"/>
    <ellipse rx="41" ry="5.8" fill="#8a4928"/>${grain}
    <path d="M0 25 Q-15 16 -6 13 Q-3 12 0 16 Q3 12 6 13 Q15 16 0 25 M-35 8l6 4" stroke="white" stroke-width="2.3" fill="white"/>`);
  add("Grain", [
    -8,
    -6,
    16,
    12
  ], `<path d="M-5 0 Q-4 -6 6 -1 Q-2 7 -5 0" fill="#ffce62" stroke="#953e24" stroke-width="1.6"/>
    <path d="M-3 -1 L1 -2" stroke="#fff9bc" stroke-width="1.6"/>`);
  add("BellShadow", [
    -24,
    -6,
    48,
    12
  ], "<ellipse rx=\"22\" ry=\"5\" fill=\"url(#shadow)\"/>");
  add("Bell", [
    -25,
    -36,
    50,
    71
  ], `<linearGradient id="brass" x2="1" y2=".1">
    <stop stop-color="#ce6f22"/><stop offset=".33" stop-color="#fff3ab"/><stop offset=".6" stop-color="#ffcb46"/><stop offset="1" stop-color="#e47823"/></linearGradient>
    <circle cy="-17" r="7" stroke="#823831" stroke-width="4" fill="none"/>
    <path d="M0 -23 Q-23 -38 -16 -18 Q-6 -17 0 -23 Q18 -12 15 -29 Q12 -33 0 -23" fill="#ff6c67" stroke="#713031" stroke-width="2"/>
    <circle cy="20" r="7.5" fill="#ff6956" stroke="#74332a" stroke-width="2.4"/>
    <path d="M-20 13 Q-15 7 -15 0 Q-15 -15 0 -15 Q15 -15 15 0 Q15 7 20 13 Q27 23 0 23 Q-27 23 -20 13Z" fill="url(#brass)" stroke="#65322c" stroke-width="2.6"/>
    <path d="M-18 13 Q0 18 18 13 M0 3v11" stroke="#b56928" stroke-width="2" fill="none"/>
    <circle cy="3" r="3.6" fill="#793632"/><ellipse cx="-7" cy="-6" rx="2.4" ry="3.3" fill="white"/>`);
  add("Chime", [
    -29,
    -40,
    62,
    39
  ], "<path d=\"M-24 -16l-3 -6 M-19 -22l-2 -9 M22 -17l5 -9 M24 -10l5 -4\" stroke=\"#ffb747\" stroke-width=\"3\" fill=\"none\"/>");
}

/**
 * 按飞羽遮挡顺序装配鹦鹉原画和玩具。
 * @param rig 鹦鹉图集。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt): void {
  rig.add("Shadow", [
    -113,
    -15,
    226,
    30
  ], "<ellipse rx=\"110\" ry=\"13\" fill=\"url(#shadow)\"/>");
  tail(rig);
  wing(rig, "Far");
  foot(rig, "R");
  foot(rig, "L");
  body(rig);
  wing(rig, "R");
  wing(rig, "L");
  head(rig);
  treats(rig);
}
