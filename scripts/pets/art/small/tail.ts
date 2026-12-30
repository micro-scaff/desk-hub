import type TKind from "@/modules/pets/species/small/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 绘制兔尾的绒球和龙猫分色的羽状长尾，仓鼠与豚鼠无需露出尾巴。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
export default function tail(kind: TKind, {
  add
}:IArt): void {
  if (kind === "rabbit") {
    const puff = "M-21 -2 Q-24 -10 -16 -13 Q-12 -22 -4 -19 Q3 -26 9 -18 Q19 -19 20 -8 Q26 -1 20 6 Q20 15 11 16 Q5 23 -3 19 Q-14 22 -16 14 Q-25 11 -21 -2";

    const box: TBox = [
      -28,
      -27,
      56,
      54
    ];

    add("Tip_Cap", box, `<path d="${puff}" fill="url(#tip)"/>`);
    add("TailLight", box, `<path d="${puff}" fill="url(#velvet)" stroke="#62383c" stroke-width="2.7"/>
      <path d="M-18 -2 Q-15 -10 -8 -9 Q-5 -15 1 -11 Q-4 -18 -10 -13 Q-18 -12 -18 -2" fill="#fff" opacity=".88"/>
      ${hairs("puff", puff, box, (x, y) => {
    return Math.atan2(y, x);
  })}`);
  } else if (kind === "chinchilla") {
    const plume = "M-20 22 C-59 35 -107 16 -108 -18 L-112 -15 Q-123 -47 -108 -71 L-114 -68 Q-107 -93 -78 -98 L-84 -94 C-57 -97 -39 -77 -52 -54 Q-60 -44 -71 -46 L-69 -51 Q-84 -37 -69 -23 L-71 -30 Q-61 -10 -24 -9Z";

    const box: TBox = [
      -123,
      -104,
      111,
      141
    ];

    add("Base_Tail", box, `<path d="${plume}" fill="url(#base)"/>`);
    add("Tip_Cap", box, "<path d=\"M-113 -70 Q-105 -91 -81 -97 L-85 -93 C-54 -95 -41 -75 -53 -54 Q-60 -45 -70 -46 L-69 -52 L-78 -41 L-82 -49 Q-90 -52 -95 -37 L-95 -47 Q-110 -41 -115 -23 Q-120 -55 -108 -72Z\" fill=\"url(#tip)\"/>");
    add("TailLight", box, `<path d="${plume}" fill="url(#shade)" stroke="#563945" stroke-width="3.4"/>
      <path d="M-110 -56 Q-101 -92 -66 -85 Q-86 -90 -108 -68 L-104 -71Z M-106 -25 Q-90 3 -80 5 L-85 0 Q-66 14 -57 15 Q-93 9 -106 -25" fill="#fff6e6" opacity=".62"/>
      <path d="M-96 -27 Q-98 -68 -70 -68 Q-90 -71 -96 -55 L-95 -60 Q-103 -50 -96 -27 M-89 -3 Q-73 11 -53 5 Q-79 6 -89 -3" fill="#55405d" opacity=".35"/>
      ${hairs("plume", plume, box, (x, y) => {
    return Math.atan2(-x - 68, y + 48);
  })}`);
  }
}
