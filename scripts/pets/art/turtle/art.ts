import type {
  IArt,
  TBox
} from "../types.ts";
import head from "./head.ts";
import shell from "./shell.ts";
import limb from "./limb.ts";

function leaves({
  add
}: IArt): void {
  add("Lettuce", [
    -60,
    -30,
    120,
    58
  ], `<ellipse rx="56" ry="10" cy="16" fill="url(#shadow)"/>
    <path d="M-47 2 Q-48 20 0 20 Q48 20 47 2Z" fill="#73cace" stroke="#54363b" stroke-width="2.8"/>
    <ellipse rx="47" ry="9" cy="1" fill="#ffefdc" stroke="#53363c" stroke-width="2.7"/>
    <ellipse rx="40" ry="6" cy="1" fill="#b17a4f"/>
    <linearGradient id="lettuce" x2=".2" y2="1"><stop stop-color="#baf56a"/><stop offset="1" stop-color="#50a439"/></linearGradient>
    <path d="M-2 5 Q-40 9 -46 -5 Q-51 -14 -41 -15 Q-42 -27 -29 -22 Q-20 -26 -17 -18 Q-8 -20 -2 5 M2 6 Q-2 -16 13 -16 Q18 -27 30 -21 Q44 -25 43 -14 Q56 -9 41 0 Q33 5 2 6" stroke="#476232" stroke-width="2.2" fill="url(#lettuce)"/>
    <path d="M-6 4 Q-20 -3 -34 -15 M-24 -7l-1 -7 M-17 -2l-13 1 M5 3 Q24 -5 34 -16 M18 -3l3 -9 M25 -6l9 -1" stroke="#f5ffb9" stroke-width="2.1" fill="none"/>
    <path d="M-19 1 Q-14 -14 -3 -7 Q10 -13 19 2 Q5 8 -19 1" fill="#ff983e" stroke="#99502b" stroke-width="2"/>
    <path d="M-5 -4 l-2 5 M8 -5 l-3 5" stroke="#ffe796" stroke-width="1.8"/>`);
}

function ball({
  add
}: IArt): void {
  add("BallShadow", [
    -24,
    -6,
    48,
    12
  ], "<ellipse rx=\"22\" ry=\"5\" fill=\"url(#shadow)\"/>");
  add("Ball", [
    -22,
    -22,
    44,
    44
  ], `<circle r="19" fill="#ffbe5e" stroke="#5b3136" stroke-width="2.9"/>
    <path d="M-19 -3 Q-5 -10 3 0 Q-6 1 -12 14 Q-5 20 5 18 Q3 6 3 0 Q16 8 18 1 Q19 -11 10 -16 Q7 -5 3 0 Q6 -14 -6 -18 Q-17 -14 -19 -3" fill="#fc624e"/>
    <circle r="18" fill="url(#gloss)"/><circle r="4" cx="3" fill="#fbf6b4"/>
    <ellipse cx="-8" cy="-10" rx="4.7" ry="2.9" transform="rotate(-29 -8 -10)" fill="#fffce8"/><circle cx="-12" cy="-4" r="1.5" fill="white"/>`);
}

/**
 * 依次叠放尾、远侧四肢、躯壳和探出的头颈。
 * @param rig 乌龟的离线原画构造器。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt): void {
  const {
    add
  } = rig;

  add("Shadow", [
    -113,
    -15,
    226,
    30
  ], "<ellipse rx=\"111\" ry=\"13\" fill=\"url(#shadow)\"/>");
  const tail = "M3 -9 Q-20 -6 -36 -14 Q-32 6 -4 10Z";

  const box: TBox = [
    -40,
    -20,
    51,
    36
  ];

  add("Base_Tail", box, `<path d="${tail}" fill="url(#base)"/>`);
  add("TailLine", box, `<path d="${tail}" stroke="#51402e" stroke-width="3" fill="url(#shade)"/>`);

  for (const foot of [
    "HR",
    "FR"
  ]) {
    limb(rig, foot);
  }

  shell(rig);
  add("Opening", [
    -53,
    -31,
    106,
    62
  ], "<ellipse rx=\"49\" ry=\"27\" cy=\"0\" fill=\"#4b392e\" stroke=\"#a7774d\" stroke-width=\"2.4\"/>");

  for (const foot of [
    "HL",
    "FL"
  ]) {
    limb(rig, foot);
  }

  head(rig);
  leaves(rig);
  ball(rig);
}
