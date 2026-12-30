import type TKind from "@/modules/pets/model/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const torsos: Record<TKind<"small">, string> = {
  rabbit: "M-57 4 Q-56 -48 -8 -53 C37 -54 58 -27 57 6 Q61 52 0 52 Q-59 54 -57 4Z",
  hamster: "M-69 3 C-75 -75 72 -74 69 3 Q70 50 0 53 Q-70 52 -69 3Z",
  "guinea-pig": "M-75 5 C-74 -38 -52 -51 0 -49 C49 -48 75 -36 75 5 Q78 50 0 51 Q-75 53 -75 5Z",
  chinchilla: "M-60 8 Q-57 -48 0 -58 Q51 -52 60 8 Q64 55 0 54 Q-65 56 -60 8Z"
};

/**
 * 身体与胸腹分区上色，浅色绒毛和肩背花纹共用躯干的运动网格。
 * @param anatomy 造型模板。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
function torso(anatomy: TKind<"small">, {
  add
}: IArt): void {
  const box: TBox = [
    -81,
    -62,
    162,
    121
  ];

  const d = torsos[anatomy];

  add("Base_Body", box, `<path d="${d}" fill="url(#base)"/>`);
  add("Ink_BackPatch", box, "<path d=\"M-49 -14 Q-38 -43 -8 -44 Q31 -44 44 -23 Q30 -4 13 -9 Q-12 -14 -18 4 Q-28 21 -49 6Z\" fill=\"url(#ink)\"/>");
  add("Ink_BackStripes", box, "<path d=\"M-41 -24 Q-26 22 -29 -35Z M-27 -36 Q-18 17 -9 -44Z M-5 -44 Q7 6 16 -42Z\" fill=\"url(#ink)\"/>");
  add("Ink_BackSpots", box, "<g fill=\"url(#ink)\"><circle cx=\"-36\" cy=\"-10\" r=\"14\"/><circle cx=\"-13\" cy=\"-22\" r=\"9\"/><circle cx=\"-12\" cy=\"-3\" r=\"5\"/></g>");
  add("Belly_Body", box, "<path d=\"M-44 21 Q-41 -9 -13 -8 L-5 -10 Q30 -14 41 10 Q49 25 34 39 Q24 50 -1 50 Q-39 49 -44 21Z\" fill=\"url(#belly)\"/>");
  add("BodyLight", box, `<path d="${d}" stroke="#64383b" stroke-width="3.1" fill="url(#shade)"/>
    <path d="${d}" fill="url(#velvet)" opacity=".55"/>
    <path d="M-46 -14 Q-33 -42 -4 -45 Q-25 -40 -32 -27 L-30 -33Z M-33 26 Q-18 39 6 38 L1 41 Q25 40 33 29 Q21 46 -1 45 Q-29 42 -33 26" fill="#fff6dc" opacity=".65"/>
    ${hairs("body", d, box, x => {
    return 1.58 - .018 * x;
  })}`);
  const bib = anatomy === "chinchilla" || anatomy === "rabbit"
    ? "M-36 -22 C-36 -40 34 -42 36 -22 L33 -8 L38 -10 Q36 0 28 2 L32 4 Q30 10 21 12 L24 15 Q5 17 0 24 Q-9 17 -23 15 L-19 11 Q-30 8 -33 1 L-27 2 Q-38 -5 -36 -22Z"
    : "M-33 -16 Q-1 -46 33 -17 Q38 18 1 19 Q-33 18 -33 -16";

  const bibBox: TBox = [
    -42,
    -40,
    84,
    70
  ];

  add("Chest_Bib", bibBox, `<path d="${bib}" fill="url(#chest)"/>`);
  add("Ruff", bibBox, `<path d="${bib}" fill="url(#ruff)"/>
    <path d="M-26 -5 Q-10 4 0 1 Q14 3 29 -7 Q22 3 13 4 L16 2 Q11 7 0 7 L-6 5 L-3 7 Q-20 6 -26 -5
    M-18 7 Q-6 13 16 7 Q8 17 -8 13 L-5 12Z" fill="white" opacity=".8"/>`);
}

/**
 * 在腕部和足跟分开绘制前后足，避免迈步时脚趾随肘关节拉长。
 * @param anatomy 造型模板。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @param id 四肢和侧面遮挡顺序。
 * @param pass 前臂藏在头下，掌心可以越过脸颊。
 * @returns {void} 无返回值。
 */
function leg(anatomy: TKind<"small">, {
  add
}: IArt, id: string, pass?: "arm" | "paw"): void {
  const fore = id.endsWith("FL") || id.endsWith("FR");

  const far = id.startsWith("Far");

  const skin = anatomy === "hamster" || anatomy === "chinchilla";

  const shape = fore ? "M-14 1 C-14 -18 13 -18 14 0 Q15 11 10 25 L10 43 Q-1 51 -10 43 Q-11 29 -14 16Z"
    : "M-22 2 Q-19 -18 1 -18 Q21 -18 23 2 Q24 16 17 28 L13 42 Q0 53 -16 43 Q-26 23 -22 2";

  const box: TBox = [
    -28,
    -22,
    56,
    77
  ];

  if (pass !== "paw") {
    add(`Base_Leg${id}`, box, `<path d="${shape}" fill="url(#base)"/>`);
    add(`Shin${id}`, box, `<path d="${shape}" fill="url(#shade)" stroke="#643639" stroke-width="2.5"/>
    <path d="M-10 10 Q-10 1 -4 -4 L-5 0 L0 -3 Q-7 5 -6 12 L-10 10" fill="#fff1d1" opacity=".67"/>
    ${hairs(`leg${id}`, shape, box, x => {
    return 1.56 - x * .02;
  })}
    ${far ? `<path d="${shape}" fill="#572e41" opacity=".18"/>` : ""}`);

  }

  if (pass === "arm") {
    return;
  }

  const rect: TBox = [
    -24,
    -18,
    48,
    35
  ];

  const pad = skin ? "M-16 1 Q-16 -11 -6 -11 Q-1 -16 6 -12 Q20 -11 17 3 Q19 12 11 12 Q2 16 -1 12 Q-8 15 -12 11 Q-18 11 -16 1"
    : "M-19 1 Q-18 -11 -6 -12 Q-1 -15 7 -12 Q18 -11 19 1 Q19 12 10 12 Q5 15 0 13 Q-11 15 -15 10 Q-20 8 -19 1";

  // 行走时保留四只脚掌的着地层名，面朝正面时再将右掌显示在身体前方。
  const foot = far ? id.slice(3) : (id.endsWith("R") ? `Front${id}` : id);

  add(`Paws_Foot${foot}`, rect, `<path d="${pad}" fill="url(#paws)"/>`);
  add(`PawLight${foot}`, rect, `<path d="${pad}" stroke="#673a3d" stroke-width="2.6" fill="url(#shade)"/>
    ${skin ? `<path d="${pad}" fill="#f7998e" opacity=".47"/>` : ""}
    <path d="M-15 0 Q-11 -10 -5 -8 L-7 -5 Q-13 -3 -15 0" fill="white" opacity=".8"/>
    <path d="M-6 12 Q-9 7 -5 3 Q-6 8 -4 12 M7 12 Q5 7 8 3 Q4 6 5 12" fill="#a25b52"/>
    ${far ? `<path d="${pad}" fill="#572e41" opacity=".16"/>` : ""}`);

  if (!far && anatomy !== "rabbit") {
    add(`Pads${id}`, rect, "<g fill=\"url(#pink)\" stroke=\"#c96b6e\" stroke-width=\".8\"><ellipse cy=\"4\" rx=\"8.4\" ry=\"5.3\"/><circle cx=\"-9\" cy=\"-3\" r=\"2.7\"/><circle cy=\"-6.6\" r=\"3.2\"/><circle cx=\"9\" cy=\"-3\" r=\"2.7\"/></g>");
  }
}

/**
 * 小宠和树栖动物共用四肢的遮挡顺序。头部与食物夹在前臂与掌心之间。
 * @param rig 图层收集器。
 * @param shape 躯干原画模板。
 * @param limb 四肢原画模板。
 * @param held 绘制前掌后方的脸和道具。
 * @returns {void} 无返回值。
 */
export default function body(rig: IArt, shape: TKind<"small">, limb: TKind<"small">, held: () => void): void {
  leg(limb, rig, "FarHR");
  leg(limb, rig, "FarFR");
  torso(shape, rig);
  leg(limb, rig, "HR");
  leg(limb, rig, "HL");
  leg(limb, rig, "FR", "arm");
  leg(limb, rig, "FL", "arm");
  held();
  leg(limb, rig, "FR", "paw");
  leg(limb, rig, "FL", "paw");
}
