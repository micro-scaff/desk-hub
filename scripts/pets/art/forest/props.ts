import type TPetDefinition from "@/modules/pets/species/TPetDefinition";
import type TKind from "@/modules/pets/model/TKind";

import shadow from "../shadow.ts";
import type {
  IArt
} from "../types.ts";

const snack: Record<TKind<"forest">, string> = {
  ferret: `<path d="M0 1 Q-12 9 -9 23 L-16 35 L-4 38 Q8 46 16 35 L9 24 Q14 10 0 1Z" fill="#ffbea2" stroke="#7a3d35" stroke-width="2.4"/>
 <path d="M0 -1 Q-22 13 -14 28 Q1 41 14 28 Q24 13 0 -1" fill="#e6804b" stroke="#894237" stroke-width="2.3"/>
 <path d="M-7 9 L6 19 M-11 17 L5 29 M1 6 L13 15" fill="none" stroke="#ffdeaf" stroke-width="3"/>`,
  fox: `<path d="M-6 3 Q-24 9 -15 28 Q-8 40 4 38 Q19 37 19 21 Q18 7 4 6Z" fill="#fa5364" stroke="#8b3941" stroke-width="2.5"/>
 <path d="M-7 5 C-16 10 -23 4 -27 -4 Q-20 -9 -9 -4 L-6 -8 Q-3 -5 -4 2 L-5 12Z" fill="#92bf46" stroke="#556328" stroke-width="2"/>
 <path d="M-12 12 Q-19 24 -2 33 Q9 36 15 21" stroke="#ffda84" stroke-width="2" fill="none"/>
 <ellipse cx="6" cy="13" rx="4.2" ry="2.7" fill="#fffbea"/>`,
  "red-panda": `<path d="M-11 43L3 2" fill="none" stroke="#505829" stroke-width="9"/><path d="M-11 43L3 2" fill="none" stroke="#adc746" stroke-width="5"/>
 <path d="M-12 30L-3 33 M-5 13L2 15" stroke="#57682a" stroke-width="2.3"/>
 <path d="M-9 27 Q-30 19 -23 1 Q-4 9 -9 27 M-2 21 Q8 0 27 1 Q19 21 -2 21 M0 9 Q-8 -1 1 -5 Q7 0 0 9" stroke="#57712c" stroke-width="2.2" fill="#8dca52"/>
 <path d="M-10 24L-20 7 M1 18L21 5" fill="none" stroke="#e3f67b" stroke-width="2"/>`
};

const toys: Record<TKind<"forest">, (add: IArt["add"]) => void> = {
  ferret(add) {
    add("Bag", [
      -90,
      -12,
      180,
      104
    ], `<path d="M-84 -4L-72 1L-64 -3L-43 0L-36 -3L-11 2L8 -2L33 0L42 -3L64 0L76 -5L84 -3L80 37L84 76L74 82H-74L-84 75L-80 33Z" fill="#e5a557" stroke="#713e35" stroke-width="3.1"/>
       <path d="M-80 0L-67 12L-63 71L-81 75L-78 36Z M81 0L67 12L64 68L81 74L78 40Z" fill="#ba6e43"/>
       <path d="M-79 74L-65 66H63L80 74L73 80H-72Z" fill="#ce844b"/>
       <path d="M-70 1L-64 16L-65 65L-49 71H60L66 65L65 15L73 -2L65 1L42 -2L34 3L7 0L-7 3L-18 2L-35 0L-43 2Z" fill="#f8c985"/>
       <path d="M-74 1L-66 17L-65 65L-80 76 M74 1L66 17L65 65L80 76 M-65 65H65" fill="none" stroke="#a76338" stroke-width="1.6"/>
       <path d="M-61 6Q18 10 60 5 M-50 57H51" fill="none" stroke="#fff1bd" stroke-width="2.4"/>
       <g transform="translate(0 34)" fill="#fff8d8" stroke="#f5a24b" stroke-width="1.5">
       ${Array.from({
    length: 7
  }, (_value, i) => {
    return `<ellipse cy="-12" rx="7" ry="10" transform="rotate(${i * 360 / 7})"/>`;
  }).join("")}
       <circle r="10" fill="#f39437"/><path d="M-5 0Q-2 -6 4 -5" stroke="#ffe099" stroke-width="2.6" fill="none"/></g>
       <path d="M-45 28L-38 32L-37 42L-46 37Z M42 17L49 22L45 30L40 24Z" fill="#ffdca0"/>`);
  },
  fox(add) {
    shadow(add, "LeafShadow", 21, 6);
    add("Leaf", [
      -24,
      -25,
      48,
      52
    ], `<path d="M0 22Q5 14 0 4" fill="none" stroke="#82412e" stroke-width="2"/>
      <path d="M0 11L-13 15L-10 10L-21 3L-17 0L-19 -9L-8 -5L-10 -14L-5 -12L0 -22L6 -12L11 -15L8 -3L18 -8L17 0L21 4L11 9L14 14Z" fill="#ed6543" stroke="#8d3b31" stroke-width="2.3"/>
      <path d="M0 12L0 -13M0 8L-13 -2M0 9L13 1M0 4L4 -7" fill="none" stroke="#ffe085" stroke-width="1.9"/>
      <path d="M-16 -6L-10 -3L-15 -2M-5 -8L0 -20L-2 -9" fill="#fff1a1"/>`);
  },
  "red-panda": function(add) {
    add("Plush", [
      -48,
      -47,
      96,
      98
    ], `<g fill="#8dd5d3" stroke="#434660" stroke-width="2.5">
      <ellipse cx="-28" cy="18" rx="14" ry="11"/><ellipse cx="28" cy="18" rx="14" ry="11"/>
      <ellipse cy="19" rx="27" ry="25"/><circle cx="-24" cy="35" r="11"/><circle cx="24" cy="35" r="11"/>
      <circle cx="-22" cy="-30" r="12"/><circle cx="22" cy="-30" r="12"/>
      <path d="M-29 -11Q-29 -36 0 -36Q29 -36 29 -11Q31 12 0 12Q-31 12 -29 -11Z"/>
     </g>
     <path d="M-17 15Q0 19 17 15Q19 37 0 39Q-19 37 -17 15Z" fill="#ecf7d9"/>
     <path d="M0 31C-20 18 -3 16 0 22C4 14 18 21 0 31" fill="#f28075"/>
     <ellipse cy="-5" rx="13" ry="9" fill="#fff1d4"/>
     <g fill="#4e3452"><circle cx="-14" cy="-14" r="3.4"/><circle cx="14" cy="-14" r="3.4"/><ellipse cy="-8" rx="4" ry="2.8"/></g>
     <path d="M-6 -3Q-3 1 0 -4Q3 1 6 -3M0 -4V-7" stroke="#4e3452" stroke-width="1.7" fill="none"/>
     <path d="M0 -34V-15 M-24 -5Q0 19 24 -5" stroke="#478c91" stroke-width="1.3" stroke-dasharray="2 3" fill="none"/>
     <path d="M-15 -15h.1 M13 -15h.1" stroke="white" stroke-width="2"/>`);
  }
};

/**
 * 分别绘制进食和玩耍道具，舔食红果时舌尖需越过果实。
 * @param rig 图层收集器。
 * @param rig.add 添加一层原画。
 * @param motion 进食和玩耍模板。
 * @returns {void} 无返回值。
 */
export default function props({
  add
}: IArt, motion: TPetDefinition<"forest">["motion"]): void {
  add("Treat", [
    -30,
    -12,
    61,
    65
  ], snack[motion.feed]);

  toys[motion.play](add);

  if (motion.feed === "fox") {
    add("Tongue", [
      -12,
      -5,
      24,
      37
    ], "<path d=\"M-8 2Q0 -2 8 2C6 10 13 27 0 27C-13 27 -6 8 -8 2Z\" stroke=\"#793340\" stroke-width=\"1.9\" fill=\"url(#pink)\"/><path d=\"M0 4V17\" stroke=\"#ca5b63\" stroke-width=\"1.5\"/><ellipse cx=\"-2\" cy=\"23\" rx=\"3\" ry=\"1.5\" fill=\"#ffe9de\"/>");
  }
}
