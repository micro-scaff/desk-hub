import type TPetDefinition from "@/modules/pets/species/TPetDefinition";

import shadow from "../shadow.ts";
import type {
  IArt
} from "../types.ts";
import body from "./body.ts";
import face from "./face.ts";
import head from "./head.ts";

function food(dog: boolean): string {
  if (!dog) {
    return "<g fill=\"#ffae88\" stroke=\"#a94942\" stroke-width=\"1.3\"><path d=\"M101 212 Q110 202 128 211 L135 207 L134 216 L127 214 Q113 221 101 212\"/><path d=\"M139 211 Q149 203 162 211 L168 207 L167 215 L161 213 Q149 218 139 211\"/></g><path d=\"M115 209l-3 6 M121 210l-3 5 M150 209l-2 5 M155 210l-2 4\" stroke=\"#fff7d1\" stroke-width=\"2\"/><path d=\"M108 212h1 M145 211h1\" stroke=\"#4c2522\" stroke-width=\"2.2\"/>";
  }

  return Array.from({
    length: 12
  }, (_item, i) => {
    const x = i < 8 ? 108 + 7 * i : 117 + 11 * (i - 8);

    const y = i < 8 ? 212 + Math.sin(i * 4) * 1.75 : 216;

    return `<g transform="translate(${x} ${y}) rotate(${i % 2 ? 22 : -18})">
      <ellipse rx="4" ry="2.7" fill="${i % 3 ? "#ce7441" : "#f5a353"}" stroke="#964631" stroke-width="1"/>
      <path d="M-2 -1h2" stroke="#ffcd80" opacity=".85" stroke-width="1.1"/></g>`;
  }).join("");
}

function bowl(add: IArt["add"], dog: boolean): void {
  add(
      "Bowl",
      [
        77,
        199,
        114,
        56
      ],
      `<linearGradient id="glaze" x2="1" y2="0">
    <stop stop-color="#368da1"/><stop offset=".26" stop-color="#81e0d5"/><stop offset=".58" stop-color="#5bc9c8"/><stop offset="1" stop-color="#34839a"/></linearGradient>
  <ellipse cx="134" cy="243" rx="55" ry="10" fill="url(#shadow)"/>
  <path d="M91 212 L177 212 Q186 232 183 237 Q180 246 135 246 Q86 246 85 236 Q83 232 91 212Z" fill="url(#glaze)" stroke="#50343b" stroke-width="2.4"/>
  <path d="M86 232 Q116 243 182 233 Q177 246 128 244 Q90 243 86 232" fill="#206379" opacity=".6"/>
  <ellipse cx="134" cy="213" rx="44" ry="10" fill="#fff3df" stroke="#633939" stroke-width="2.2"/>
  <ellipse cx="134" cy="213" rx="37.5" ry="6.8" fill="#843635"/>
  ${food(dog)}
  <path d="M134 239 Q118 228 128 226 Q132 225 134 229 Q140 221 143 229 Q144 232 134 239" fill="#fffbf4"/>
  <path d="M96 223 l-2 5" stroke="#d6fff4" stroke-width="3.6"/><circle cx="100" cy="224" r="1.3" fill="white"/>`
  );
}

function ball(add: IArt["add"]): void {
  add(
      "Ball",
      [
        -21,
        -21,
        42,
        42
      ],
      `<radialGradient id="rubber" cx=".34" cy=".25" r=".8"><stop stop-color="#ffb598"/><stop offset=".58" stop-color="#ff7255"/><stop offset="1" stop-color="#c94146"/></radialGradient>
    <circle r="18" fill="url(#rubber)" stroke="#6a3336" stroke-width="2.5"/>
    <path d="M-17 -1 Q1 -13 17 -4 L17 2 Q-2 -5 -17 6" fill="#ffdf71"/>
    <path d="M-15 9 Q0 0 16 5" stroke="#ffd865" stroke-width="1.5" fill="none"/>
    <circle r="17.4" fill="url(#gloss)"/><ellipse cx="-6" cy="-11" rx="4.2" ry="2.8" fill="#fff"/>
    <circle cx="1" cy="-13" r="1.5" fill="#fff9c8"/>`
  );
}

/**
 * 碗沿遮住下巴，舌尖、粮粒和飞盘在口鼻前方独立运动。
 * @param rig 按遮挡顺序收集图层。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt, pet: TPetDefinition<"companion">): void {
  const {
    anatomy, motion
  } = pet;

  const dog = anatomy === "dog";

  const {
    add
  } = rig;

  body(rig, dog);
  head(rig, dog);
  bowl(add, motion.feed === "dog");
  shadow(add, "BallShadow", 21, 5);

  if (motion.play === "cat") {
    ball(add);
  }

  face(rig, dog);

  if (motion.feed === "dog") {
    add("Kibble", [
      -9,
      -6,
      18,
      12
    ], "<ellipse rx=\"7\" ry=\"4\" fill=\"#d8883b\" stroke=\"#733932\" stroke-width=\"1.5\"/><path stroke=\"#ffc764\" d=\"M-4 -1h5\" stroke-width=\"1.6\"/>");
  }

  if (motion.play === "dog") {
    add("Disc", [
      -35,
      -15,
      70,
      30
    ], `<path d="M-32 -1 Q-29 -9 0 -8 Q30 -9 32 -1 L32 4 Q21 15 -20 10 Q-34 7 -32 -1" fill="#1e9696" stroke="#423043" stroke-width="2.4"/>
      <ellipse rx="31" ry="8" cy="-1" fill="#6be3d5" stroke="#524050" stroke-width="1.8"/>
      <ellipse rx="22" ry="5" cy="-1" fill="#25adbd" stroke="#fff3b2" stroke-width="1.8"/>
      <path d="M-18 5 Q1 10 23 4" fill="none" stroke="white" stroke-width="2"/>`);
  }
}
