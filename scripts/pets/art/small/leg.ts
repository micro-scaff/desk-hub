import type TKind from "@/modules/pets/species/small/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 在腕部和足跟分开绘制前后足，避免迈步时脚趾随肘关节拉长。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @param id 四肢和侧面遮挡顺序。
 * @param pass 前臂藏在头下，掌心可以越过脸颊。
 * @returns {void} 无返回值。
 */
export default function leg(kind: TKind, {
  add
}:IArt, id: string, pass?: "arm" | "paw"): void {
  const fore = id.endsWith("FL") || id.endsWith("FR");

  const far = id.startsWith("Far");

  const skin = kind === "hamster" || kind === "chinchilla";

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

  if (!far && kind !== "rabbit") {
    add(`Pads${id}`, rect, "<g fill=\"url(#pink)\" stroke=\"#c96b6e\" stroke-width=\".8\"><ellipse cy=\"4\" rx=\"8.4\" ry=\"5.3\"/><circle cx=\"-9\" cy=\"-3\" r=\"2.7\"/><circle cy=\"-6.6\" r=\"3.2\"/><circle cx=\"9\" cy=\"-3\" r=\"2.7\"/></g>");
  }
}
