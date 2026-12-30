import eyes from "../eyes.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import body from "./body.ts";

/**
 * 生成带斑点的鹌鹑蛋及四片可旋转的折纸风车。
 * @param rig 蛇的图集。
 * @param rig.add 图层收集入口。
 * @returns {void} 无返回值。
 */
function props({
  add
}: IArt): void {
  add("Treat", [
    -19,
    -23,
    38,
    46
  ], `<path d="M0 -20 C14 -20 27 19 0 19 C-27 19 -14 -20 0 -20Z" fill="#fff5d9" stroke="#694031" stroke-width="2.8"/>
    <path d="M-14 4 Q-4 22 14 4 Q13 18 0 18 Q-13 18 -14 4" fill="#e7ba80"/>
    <g fill="#946244"><circle cx="-8" cy="2" r="3"/><circle cx="5" cy="-8" r="3.6"/><circle cx="4" cy="9" r="2.4"/><circle cx="10" cy="-1" r="1.6"/><circle cx="-3" cy="-12" r="1.7"/></g>`);
  add("Stick", [
    -8,
    -5,
    16,
    96
  ], "<rect x=\"-3\" width=\"6\" height=\"88\" rx=\"3\" stroke=\"#774529\" stroke-width=\"2.4\" fill=\"#f8c574\"/>");
  add("Pinwheel", [
    -37,
    -37,
    74,
    74
  ], `${[
    "#ff7954",
    "#58cecd",
    "#ffcb45",
    "#f18ab6"
  ].map((color, i) => {
    return `<g transform="rotate(${90 * i})"><path d="M0 0 Q-8 -22 20 -27 L16 -9 Q16 4 0 0" fill="${color}" stroke="#703640" stroke-width="2.2"/><path d="M1 -4 Q3 -14 17 -24 L13 -10 Q10 -16 1 -4" fill="#fff" opacity=".59"/></g>`;
  }).join("")}<circle r="6.4" fill="#fff9b7" stroke="#673433" stroke-width="2.5"/><circle r="2.3" fill="#ef8261"/>`);
}

const outline = "#523337";

/**
 * 绘制圆润的幼蛇，腹鳞、唇缘和额斑均可单独着色。
 * @param rig 按遮挡顺序收集各层原画。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt): void {
  const {
    add
  } = rig;

  body(rig);
  const box: TBox = [
    -81,
    -68,
    162,
    128
  ];

  const d = "M0 -61 C41 -61 67 -39 72 -8 C86 38 42 55 0 55 C-42 55 -86 38 -72 -8 C-67 -39 -41 -61 0 -61Z";

  add("Base_Head", box, `<path d="${d}" fill="url(#base)"/>`);
  add("Belly_Chin", box, "<path d=\"M-73 16 Q-62 25 -41 23 Q-27 23 -16 17 Q0 10 16 17 Q38 31 73 16 C64 67 -64 67 -73 16\" fill=\"url(#belly)\"/>");
  add("Ink_Spots", box, `<g fill="url(#ink)">
    <ellipse cy="-35" rx="9" ry="8"/><circle cx="-18" cy="-40" r="5"/><circle cx="18" cy="-40" r="5"/>
    <circle cx="53" cy="-16" r="5"/><circle cx="-53" cy="-16" r="5"/></g>`);
  add("Ink_Stripes", box, "<path d=\"M-10 -54 Q0 -8 10 -54 Q0 -59 -10 -54 M-34 -46 Q-20 -14 -18 -51Z M34 -46 Q20 -14 18 -51Z\" fill=\"url(#ink)\"/>");
  add("Ink_Patch", box, "<path d=\"M-47 -38 Q-13 -69 25 -49 Q57 -37 52 -20 Q26 -29 12 -22 Q-13 -12 -26 -25Z\" fill=\"url(#ink)\"/>");
  add("HeadLight", box, `<path d="${d}" fill="url(#shade)" stroke="${outline}" stroke-width="3.4"/>
    <path d="M-46 -32 Q-31 -49 -11 -47 M-8 42 Q17 46 34 38" fill="none" stroke="#fffde7" opacity=".66" stroke-width="3.3"/>`);
  add("Brows", [
    -53,
    -28,
    106,
    15
  ], "<path d=\"M-48 -19 l10 -4 M48 -19 l-10 -4\" fill=\"none\" stroke=\"#55393a\" opacity=\".65\" stroke-width=\"3.2\"/>");
  add("Sheen", box, `<path d="M-59 -25 Q-42 -53 -8 -55 Q-18 -53 -35 -42 Q-49 -34 -59 -25 M41 -43 Q59 -32 64 -13 Q51 -35 41 -43" fill="#ffffe7" opacity=".82"/>
    <ellipse cx="-52" cy="-35" rx="8" ry="3" transform="rotate(-44 -52 -35)" fill="white"/><circle cx="-61" cy="-24" r="2.4" fill="#fff"/>`);
  add("Cheeks", box, [
    -1,
    1
  ].map(s => {
    return `<g transform="scale(${s},1)"><ellipse cx="50" cy="20" rx="21" ry="11" fill="url(#blush)"/><path d="M44 19 l-2 4 M50 18 l-2 4 M56 18 l-2 4" fill="none" stroke="#dc775f" stroke-width="1.7"/></g>`;
  }).join(""));
  eyes(rig);
  add("Snout", [
    -25,
    -16,
    50,
    29
  ], `<path d="M-6 -7 l1 3 M6 -7 l-1 3 M-17 5 Q0 16 17 5" stroke="${outline}" fill="none" stroke-width="3.2"/>`);
  add("Mouth", [
    -19,
    0,
    38,
    28
  ], `<path d="M-15 7 Q0 9 15 7 C10 31 -10 31 -15 7Z" fill="#863749" stroke="${outline}" stroke-width="2.6"/>
    <path d="M-8 17 Q0 12 8 17 Q0 26 -8 17" fill="#ff9b81"/>`);
  add("Nose_Tongue", [
    -14,
    -4,
    28,
    41
  ], `<path d="M-4 2 Q0 -1 4 2 L3 20 L10 32 L0 25 L-10 32 L-3 20Z" fill="url(#nose)" stroke="#913d4e" stroke-width="1.8"/>
    <path d="M-1 4 V17" stroke="#ffd9cd" stroke-width="1.6"/>`);
  props(rig);
}
