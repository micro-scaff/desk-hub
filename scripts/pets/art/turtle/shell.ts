import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 各肢的鳞片、趾甲和阴影共享腿部网格，远侧增加明暗对比。
 * @param rig 当前图集。
 * @param id 前后脚编号。
 * @returns {void} 无返回值。
 */
function limb(rig: IArt, id: string): void {
  const {
    add
  } = rig;

  const box: TBox = [
    -26,
    -16,
    56,
    80
  ];

  const shape = "M-19 0 C-15 -16 15 -17 19 -1 Q21 10 17 24 L21 33 Q29 53 16 54 Q9 59 2 56 Q-8 60 -17 54 Q-27 48 -20 32 Q-15 22 -19 0Z";

  add(`Paws_Foot${id}`, box, `<path d="${shape}" fill="url(#paws)"/>`);
  add(`FootDetails${id}`, box, `<path d="${shape}" fill="url(#shade)" stroke="#533f2e" stroke-width="3.2"/>
    <path d="M-19 21 Q-6 28 15 18 Q11 26 -2 25 Q-15 27 -19 21" fill="#315d38" opacity=".34"/>
    <path d="M-15 31 Q-11 24 -4 31 L-5 36 L-12 37Z M-1 30 L4 27 L11 31 L6 36 L-1 36Z M-7 40 L0 37 L5 40 L3 45 L-5 44Z" fill="#487549" opacity=".49"/>
    <path d="M-17 35 Q-21 42 -16 45 M-3 31l2 -1 M10 39l3 -1" stroke="#fffedb" stroke-width="2.3" fill="none" opacity=".72"/>
    <path d="M-16 54 Q-16 45 -10 46 Q-6 49 -6 56 Q-10 58 -16 54 M-2 56 Q0 43 6 48 Q10 51 9 57 Q3 60 -2 56 M12 55 Q13 42 19 46 Q23 48 21 54 Q17 57 12 55" stroke="#704735" stroke-width="1.7" fill="#fff0c4"/>
    ${id.endsWith("R") ? `<path d="${shape}" fill="#392939" opacity=".23"/>` : ""}`);
}

// 每片甲盾的轮廓与相邻盾片共享边界，中间的拱面更大。
const cells = [
  "M-87 4 Q-86 -34 -64 -52 L-49 -29 L-59 6Z",
  "M-64 -52 Q-52 -80 -15 -93 L-17 -67 L-43 -58 L-49 -29Z",
  "M-15 -93 Q21 -97 47 -78 L29 -59 L-17 -67Z",
  "M-17 -67 L29 -59 L35 -28 L12 -10 L-19 -24 L-25 -46Z",
  "M-43 -58 L-17 -67 L-25 -46 L-19 -24 L-24 -5 L-59 6 L-49 -29Z",
  "M-19 -24 L12 -10 L21 19 L-27 24 L-24 -5Z",
  "M-59 6 L-24 -5 L-27 24 L-88 16 L-87 4Z",
  "M29 -59 L47 -78 Q80 -56 83 -23 L56 -9 L35 -28Z",
  "M12 -10 L35 -28 L56 -9 L48 20 L21 19Z",
  "M56 -9 L83 -23 L92 18 L48 20Z"
];

function inlays(): string {
  return cells.map((path, index) => {
    const shade = index % 3 === 2 ? "#0a4953" : "#fff7ad";

    return `<path d="${path}" fill="${shade}" fill-opacity=".13" stroke="#3b5143" stroke-width="3.6"/>`;
  }).join("");
}

/**
 * 层叠背甲、盾片纹路和边缘缘盾，腹甲和背甲独立染色。
 * @param rig 龟的图层构造器。
 * @returns {void} 无返回值。
 */
export default function shell(rig: IArt): void {
  const {
    add
  } = rig;

  const box: TBox = [
    -99,
    -99,
    198,
    134
  ];

  const back = "M-91 2 Q-87 -45 -55 -72 Q-30 -93 3 -92 Q58 -90 80 -29 L89 3 Q78 27 -4 28 Q-68 27 -91 2Z";

  const belly = "M-85 6 Q-87 38 -40 52 Q0 61 53 45 Q80 33 86 6Z";

  const band = "M-92 -1 Q-29 33 80 -2 Q94 -8 94 9 Q85 34 5 37 Q-73 39 -93 14 Q-98 4 -92 -1Z";

  const lower: TBox = [
    -99,
    -11,
    198,
    72
  ];

  limb(rig, "HR");
  limb(rig, "FR");
  add("Belly_Plastron", lower, `<path d="${belly}" fill="url(#belly)"/>`);
  add("PlastronLight", lower, `<path d="${belly}" fill="url(#shade)" stroke="#603d31" stroke-width="3.3"/>
    <path d="M-78 23 Q-18 55 72 21 Q65 31 54 39 Q-44 62 -78 23" fill="#925339" opacity=".27"/>
    <path d="M-38 34 Q-35 47 -27 54 M10 35 Q10 45 9 54 M49 26 L43 46" stroke="#aa6e40" stroke-width="1.9" fill="none" opacity=".88"/>
    <path d="M-20 51 Q-13 53 -4 50 M17 48l9 -1" stroke="#fffef0" stroke-width="2.4"/>`);
  add("Tip_Dome", box, `<path d="${back}" fill="url(#tip)"/>`);
  const marks = {
    Patch: "<path d=\"M-75 -20 Q-67 -44 -60 -42 L-54 -29 L-63 -8 L-76 -3Z M-44 -37 Q-42 -59 -23 -60 Q-32 -47 -25 -27 L-30 -13 L-52 -3Z M-15 -60 L22 -54 L28 -31 L11 -17 L-14 -29 L-20 -47Z M-14 -16 L7 -6 L11 11 L-22 11 L-19 -2Z M41 -70 Q65 -56 75 -25 L57 -18 L41 -32 L36 -56Z\"/>",
    Stripes: "<path d=\"M-84 -10 Q-38 -22 -12 -83 Q-18 -42 -55 -20 L-59 -15 Q-67 -11 -84 -10 M-67 4 Q-10 -10 10 -84 Q11 -20 -67 4 M-21 10 Q19 -8 34 -81 Q42 -15 -21 10 M24 18 Q62 -12 51 -64 Q84 -11 24 18\"/>",
    Spots: "<ellipse cx=\"-36\" cy=\"-35\" rx=\"8\" ry=\"12\" transform=\"rotate(15 -36 -35)\"/><circle cx=\"-64\" cy=\"-20\" r=\"6\"/><circle cx=\"1\" cy=\"-42\" r=\"11\"/><circle cx=\"-7\" cy=\"0\" r=\"7\"/><circle cx=\"-39\" cy=\"4\" r=\"4\"/><circle cx=\"19\" cy=\"-49\" r=\"6.8\"/><circle cx=\"10\" cy=\"-72\" r=\"7\"/><circle cx=\"51\" cy=\"-42\" r=\"11\"/><circle cx=\"34\" cy=\"-6\" r=\"10\"/>"
  };

  for (const [
    type,
    paths
  ] of Object.entries(marks)) {
    add(`Ink_Dome${type}`, box, `<g fill="url(#ink)">${paths}</g>`);
  }

  add("Scutes", box, `<clipPath id="shellClip"><path d="${back}"/></clipPath>
    <g clip-path="url(#shellClip)">
      ${inlays()}
      <path d="M-74 -26 L-64 -45 L-53 -29 L-63 0 M-44 -29 L-39 -54 L-26 -58 M-15 -61 L24 -55 Q29 -40 30 -33 M-14 -18 L7 -7 M36 -59 L46 -71 Q66 -60 73 -34" stroke="#f7fdaa" stroke-width="2.3" stroke-opacity=".69" fill="none"/>
      <path d="M-49 -46 Q-23 -83 17 -84 L12 -83 Q54 -75 64 -42 Q34 -71 7 -68 Q-13 -73 -49 -46" fill="url(#cream)" opacity=".41"/>
      <path d="M-39 -41 Q-33 -39 -29 -46 Q-28 -41 -39 -41 M-12 -45 Q-9 -56 7 -50 Q-6 -50 -12 -45 M-3 -41 Q11 -33 13 -42 Q10 -30 -3 -41" fill="#e3ffe0" opacity=".6"/>
      <path d="${back}" fill="url(#shade)"/>
    </g>
    <path d="${back}" fill="none" stroke="#553b34" stroke-width="3.6"/>
    <path d="M-80 -17 Q-57 -83 -1 -86 Q34 -86 55 -63" stroke="url(#rim)" stroke-width="3.2" fill="none"/>
    <ellipse cx="-39" cy="-67" rx="11" ry="4.2" transform="rotate(-34 -39 -67)" fill="#fffadc" opacity=".8"/>
    <circle cx="-52" cy="-55" r="3.1" fill="#f5ffd3"/>`);

  // 近侧腿根位于腹甲前、甲缘后，动作中不会越过甲壳边缘。
  limb(rig, "HL");
  limb(rig, "FL");
  add("Belly_Rim", lower, `<path d="${band}" fill="url(#belly)"/>`);
  add("RimShine", lower, `<path d="${band}" fill="url(#shade)" stroke="#624432" stroke-width="3"/>
    <path d="M-91 7 Q-36 41 89 6" fill="none" stroke="#fffdda" stroke-width="3"/>
    <path d="M-75 8 Q-80 13 -77 24 M-51 12 Q-54 18 -50 31 M-16 16 Q-18 23 -16 36 M19 14 Q25 20 24 34 M54 7 Q61 17 61 27 M78 1 L84 17" stroke="#a8714c" stroke-width="1.9" fill="none"/>
    <path d="M-71 15l5 2 M-44 22l12 2 M-10 25l15 1 M33 21l13 -2" stroke="#be8937" stroke-width="2.1" opacity=".58" fill="none"/>`);
}
