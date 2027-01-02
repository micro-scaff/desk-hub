/** 狗狗的分层原画、狗粮碗与飞盘。 */
import shadow from "../shadow.ts";
import type {
  IArt
} from "../types.ts";
import body from "./body.ts";
import face from "./face.ts";
import head from "./head.ts";

/**
 * 在碗口内按两排布置狗粮颗粒。
 * @returns 食物的矢量图层片段。
 */
function food(): string {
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

/**
 * 让碗沿遮住口鼻下方的粮粒。
 * @param add 图层收集回调。
 * @returns {void} 无返回值。
 */
function bowl(add: IArt["add"]): void {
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
  ${food()}
  <path d="M134 239 Q118 228 128 226 Q132 225 134 229 Q140 221 143 229 Q144 232 134 239" fill="#fffbf4"/>
  <path d="M96 223 l-2 5" stroke="#d6fff4" stroke-width="3.6"/><circle cx="100" cy="224" r="1.3" fill="white"/>`
  );
}

/**
 * 碗沿遮住下巴，舌尖、粮粒和飞盘在口鼻前方独立运动。
 * @param rig 按遮挡顺序收集图层。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt): void {

  const {
    add
  } = rig;

  body(rig);
  head(rig);
  bowl(add);
  shadow(add, "BallShadow", 21, 5);

  face(rig);

  add("Kibble", [
    -9,
    -6,
    18,
    12
  ], "<ellipse rx=\"7\" ry=\"4\" fill=\"#d8883b\" stroke=\"#733932\" stroke-width=\"1.5\"/><path stroke=\"#ffc764\" d=\"M-4 -1h5\" stroke-width=\"1.6\"/>");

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
