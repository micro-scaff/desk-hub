import type TKind from "@/modules/pets/model/TKind";

import fur from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 分层绘制肩腿、渐深的袜套、脚趾和掌垫。
 * @param anatomy 造型模板。
 * @param rig 绘制接口。
 * @param rig.add 添加图层。
 * @param id 前后及内外侧。
 * @param part 身体后方的腿或前方分开的手臂与掌心。
 * @returns {void} 无返回值。
 */
export default function leg(anatomy: TKind<"forest">, {
  add
}: IArt, id: string, part: "far" | "arm" | "foot"): void {
  const fore = id.startsWith("F");

  const far = part === "far";

  const key = far ? `Far${id}` : id;

  const shape = fore ? "M-16 0 Q-15 -16 1 -15 Q17 -14 16 1 L12 27 L11 45 Q1 52 -12 45 Q-16 14 -16 0Z" : "M-22 4 Q-20 -17 -2 -17 Q22 -17 22 7 Q22 22 16 29 Q13 35 14 44 Q1 54 -15 44 Q-14 38 -17 34 Q-24 21 -22 4Z";

  const area: TBox = [
    -26,
    -21,
    52,
    75
  ];

  if (part !== "foot") {
    add(`Base_Leg${key}`, area, `<path d="${shape}" fill="url(#base)"/>`);
    add(`Paws_Sock${key}`, area, `<clipPath id="clip${key}"><path d="${shape}"/></clipPath>
   <path d="${anatomy === "red-panda" ? shape : "M-25 24 Q-20 20 -5 17 L-8 21 L5 18 L6 22 Q19 22 24 18 V50 H-25 Z"}" fill="url(#paws)" clip-path="url(#clip${key})"/>`);
    add(`LegShine${key}`, area, `<linearGradient id="shoulder${key}" x2="0" y2="1"><stop stop-color="#603338" stop-opacity="${far ? 1 : .2}"/><stop offset=".34" stop-color="#603338"/></linearGradient>
     <path d="${shape}" stroke="url(#shoulder${key})" fill="url(#shade)" stroke-width="2.6"/>
     ${far ? `<path d="${shape}" fill="#43182d" opacity=".19"/>` : ""}
     ${fur(`fur${key}`, shape, area, x => {
    return 1.57 - x * .018;
  })}`);
  }

  if (part === "arm") {
    return;
  }

  const name = far || id.endsWith("L") ? id : `Front${id}`;

  const pad = "M-19 2 Q-19 -10 -8 -11 Q-1 -15 8 -11 Q19 -10 19 1 Q20 11 11 12 Q5 14 0 13 Q-5 14 -11 12 Q-20 11 -19 2";

  const foot: TBox = [
    -23,
    -17,
    46,
    35
  ];

  add(`Paws_Foot${name}`, foot, `<path d="${pad}" fill="url(#paws)"/>`);
  add(`FootLight${name}`, foot, `<path d="${pad}" stroke="#59333c" stroke-width="2.6" fill="url(#shade)"/>
 <path d="M-14 0 Q-12 -8 -5 -8 L-7 -6 Q-10 -5 -14 0" fill="#ffefd8" opacity=".78"/>
 <path d="M-7 11 Q-10 6 -6 3 M7 11 Q5 7 8 3" stroke="#583235" stroke-width="1.55" fill="none"/>
 ${far ? `<path d="${pad}" fill="#39162b" opacity=".22"/>` : ""}`);

  if (!far) {
    add(`Pads${id}`, foot, "<g fill=\"url(#pink)\" stroke=\"#e57d78\" stroke-width=\".75\"><path d=\"M-9 6 Q-9 2 0 -1 Q14 2 8 8 Q4 11 1 9 Q-8 12 -9 6\"/><ellipse cx=\"-10\" cy=\"-3\" rx=\"3\" ry=\"3.4\"/><ellipse cy=\"-6.5\" rx=\"3.5\" ry=\"3.9\"/><ellipse cx=\"10\" cy=\"-3\" rx=\"3\" ry=\"3.4\"/></g>");
  }
}
