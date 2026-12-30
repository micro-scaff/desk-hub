import type TKind from "@/modules/pets/model/TKind";

import shadow from "../shadow.ts";
import type {
  IArt
} from "../types.ts";

function wheel(rig: IArt): void {
  const treads = Array.from({
    length: 28
  }, (_value, i) => {
    return `<g transform="rotate(${360 * i / 28})"><path d="M0 -107V-98" stroke="#297786" stroke-width="3"/>
      <path d="M3 -107V-99" stroke="#c3fff6" stroke-width="1.9"/></g>`;
  }).join("");

  const spokes = Array.from({
    length: 8
  }, (_value, i) => {
    return `<path d="M-5 -8L-3 -95H3L5 -8Z" transform="rotate(${i * 45})" fill="#72bac5" stroke="#418497" stroke-width="1.3"/>`;
  }).join("");

  rig.add("Stand", [
    -97,
    -9,
    194,
    139
  ], `<ellipse cy="120" rx="96" ry="9" fill="url(#shadow)"/>
    <path d="M-15 0L-44 105H44L15 0Z" stroke="#493645" fill="#5276ae" stroke-width="4"/>
    <rect x="-81" y="101" width="162" height="19" rx="9" stroke="#583440" stroke-width="3" fill="#72b7c2"/>
    <path d="M-70 106H72" stroke="#caf4ed" stroke-width="3"/>`);
  rig.add("Wheel", [
    -115,
    -115,
    230,
    230
  ], `<circle r="99" fill="#e1f6f3" fill-opacity=".79"/>
    ${spokes}
    <circle r="18" fill="#53a8b3" stroke="#296e7e" stroke-width="3"/>
    <circle r="11" fill="#ffa462" stroke="#994639" stroke-width="3"/><circle cx="-4" cy="-4" r="3" fill="#ffeed2"/>
    <circle r="102" fill="none" stroke="#493441" stroke-width="17"/>
    <circle r="102" fill="none" stroke="#63c8c1" stroke-width="12"/>
    <circle r="107" fill="none" stroke="#c6ffdf" stroke-width="2.2"/>
    ${treads}
    <path d="M-8 -103Q-8 -116 1 -109Q12 -114 9 -102L4 -96Q0 -92 -8 -103" fill="#ff9964" stroke="#974436" stroke-width="2"/>`);
}

function bath(rig: IArt, front: boolean): void {
  if (!front) {
    rig.add("Basin", [
      -105,
      -36,
      210,
      81
    ], `<ellipse cy="36" rx="102" ry="8" fill="url(#shadow)"/>
      <ellipse rx="96" ry="30" fill="#648aa9" stroke="#593245" stroke-width="3"/>
      <ellipse cy="6" rx="89" ry="25" fill="#e6b27a" stroke="#794d45" stroke-width="2"/>`);

    return;
  }

  rig.add("SandBath", [
    -105,
    -18,
    210,
    65
  ], `<path d="M-94 -3Q-68 -22 -34 -4Q-14 -12 11 -2Q39 -12 52 -4Q71 -15 94 -4Q92 21 5 26Q-75 28 -94 -3" fill="#ffdd96" stroke="#b7754a" stroke-width="2"/>
    <path d="M-97 -6Q-109 1 -82 23 C-62 49 62 49 82 23Q109 1 97 -6Q69 16 0 15Q-69 16 -97 -6Z" fill="#86d3e2" stroke="#5e3943" stroke-width="3"/>
    <path d="M-93 4Q-6 37 91 5" fill="none" stroke="#f2ffff" stroke-width="3.2"/>
    <path d="M-74 24Q-14 35 75 22Q58 39 -6 37Q-52 36 -74 24" fill="#5ca3c7"/>
    <path d="M-12 27H-4M-1 27H2M7 27H12" stroke="#e9ffff" stroke-width="3.3"/>
    <path d="M-68 -5h2M-57 -1h1M-49 1h1M57 -2h3M67 2h1M8 6h2" stroke="#d49962" stroke-width="3"/>`);

  for (let i = 0; i < 6; i++) {
    rig.add(`Dust${i}`, [
      -12,
      -12,
      24,
      24
    ], `<circle cx="-5" r="4" fill="#ffcf84" stroke="#b87f50" stroke-width="1.4"/>
      <circle cx="4" cy="4" r="3" fill="#ffe89b" stroke="#b88350" stroke-width="1.2"/>
      <circle cx="5" cy="-6" r="2" fill="#ffdf99"/>`);
  }
}

/**
 * 按遮挡关系布置柳草圈、跑轮、雏菊和浴沙盆。
 * @param toy 玩耍模板。
 * @param rig 图集收集器。
 * @param front 是否绘制遮在动物前方的部件。
 * @returns {void} 无返回值。
 */
export default function play(toy: TKind<"small">, rig: IArt, front: boolean): void {
  const {
    add
  } = rig;

  if (toy === "chinchilla") {
    bath(rig, front);
  }

  if (toy === "hamster" && !front) {
    wheel(rig);
  }

  if (toy === "rabbit" && front) {
    add("WillowRing", [
      -34,
      -33,
      68,
      71
    ], `<circle r="21" stroke="#7a4835" stroke-width="10" fill="none"/>
      <circle r="21" stroke="#dc9948" stroke-width="6.4" fill="none"/>
      <circle r="21" stroke="#ffdc86" stroke-dasharray="5 4.42" stroke-width="6.4" fill="none"/>
      <path d="M-4 23Q-23 37 -29 17Q-16 12 -4 23M1 23Q14 5 25 13Q21 29 1 23Z" fill="#8acc58" stroke="#536331" stroke-width="2.4"/>
      <path d="M-5 23L-20 20M4 23L16 17" stroke="#fff4a8" stroke-width="2"/>
      <path d="M-3 20Q0 10 5 19Q17 18 10 25Q15 35 4 31Q0 37 -5 31Q-15 33 -10 25Q-15 15 -3 20" fill="#ffa3b0" stroke="#a14b59" stroke-width="1.9"/>
      <circle cy="25" r="5" fill="#ffeb7a" stroke="#ae6236" stroke-width="1.5"/>`);
    shadow(add, "RingShadow", 29, 7, 2, 3);
  }

  if (toy === "guinea-pig" && front) {
    const petals = Array.from({
      length: 8
    }, (_value, i) => {
      return `<ellipse cx="0" cy="-10" rx="5" ry="9" transform="rotate(${i * 45})" fill="#fffdeb" stroke="#ba7852" stroke-width="1.7"/>`;
    }).join("");

    add("Daisy", [
      -32,
      -27,
      64,
      72
    ], `<ellipse cy="35" rx="25" ry="6" fill="url(#shadow)"/>
      <path d="M0 34L1 10" stroke="#517246" stroke-width="4"/>
      <path d="M-2 30Q-24 37 -24 17Q-8 11 -2 30M1 33Q4 12 23 15Q26 30 1 33Z" fill="#8dcb59" stroke="#4c6f36" stroke-width="2"/>
      <path d="M-15 23L-3 29M5 28L17 20" stroke="#eaf592" stroke-width="2"/>
      ${petals}
      <circle r="8" fill="#ffc945" stroke="#b3673b" stroke-width="2"/>
      <ellipse cx="-3" cy="-2" rx="2.7" ry="1.8" fill="#ffefd0"/>`);
  }
}
