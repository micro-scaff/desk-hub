import hairs from "./fur.ts";
import type {
  IArt,
  TBox
} from "./types.ts";

const line = "#693831";

/**
 * 分别绘制腿部、脚掌、肉垫和接触地面的投影。
 * @param rig 当前物种的骨骼和图层构造器。
 * @param id 前后与左右的足部代号。
 * @param behind 是否仅补绘侧身时由躯干遮挡的远侧前腿。
 * @returns {void} 无返回值。
 */
export default function leg(rig: IArt, id: "FL" | "FR" | "HL" | "HR", behind = false): void {
  const {
    add
  } = rig;

  const near = id.endsWith("L");

  const shape = "M-17 4 Q-19 -13 -1 -13 Q19 -14 18 6 Q19 19 14 34 L12 62 Q-1 71 -12 61 Q-13 39 -16 25 Q-21 14 -17 4";

  const box: TBox = [
    -23,
    -17,
    46,
    89
  ];

  const name = behind ? "FarFR" : id;

  if (!behind) {

    // 脚掌抬起时，投影留在地面并减淡。
    add(`Contact${id}`, [
      -22,
      -6,
      44,
      12
    ], "<ellipse rx=\"21\" ry=\"5\" fill=\"url(#shadow)\"/>");
  }

  const edge = near ? "M18 6 Q19 19 14 34 L12 62 Q-1 71 -12 61 Q-13 39 -16 25 Q-21 14 -17 4" : shape;

  const contour = near ? `url(#taper${id})` : line;

  const taper = near ? `<linearGradient id="taper${id}" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="27">
    <stop stop-color="${line}" stop-opacity="0"/><stop offset="1" stop-color="${line}"/></linearGradient>` : "";

  add(`Base_Leg${name}`, box, `${taper}<path d="${shape}" fill="url(#base)"/><path d="${edge}" fill="none" stroke="${contour}" stroke-width="2.5"/>`);
  add(
      `Shin${name}`,
      box,
      `<path d="${shape}" fill="url(#shade)"/><path d="${edge}" fill="none" stroke="${contour}" stroke-width="1.1"/>${hairs(`leg${name}`, shape, box, x => {
        return 1.57 - 0.017 * x;
      })}
    <path d="M-12 39 Q-16 22 -10 13 L-10 22 L-6 19 Q-12 27 -12 39" fill="#fff5d5" opacity=".52"/>
    ${near ? "" : `<path d="${shape}" fill="#6f373a" opacity=".13"/>`}`
  );

  if (behind) {
    return;
  }

  if (near) {
    add(`Joint${id}`, box, `<path d="M-17 20 Q-20 11 -17 4 Q-19 -13 -1 -13 Q19 -14 18 6 Q18 14 17 18" fill="none" stroke="${line}" stroke-width="2.5"/>`);
  }

  const pad = "M-17 3 C-17 -6 -11 -13 -6 -12 Q-1 -16 6 -12 Q17 -10 18 3 Q18 14 0 14 Q-18 14 -17 3";

  const rect: TBox = [
    -22,
    -18,
    45,
    37
  ];

  add(`Paws_Foot${id}`, rect, `<path d="${pad}" fill="url(#paws)" stroke="${line}" stroke-width="2.7"/>`);
  add(
      `PawLight${id}`,
      rect,
      `<path d="${pad}" fill="url(#shade)" stroke="${line}" stroke-width="1.25"/><path d="M-12 -5 Q-10 -10 -5 -10 Q-6 -6 -12 -5" fill="white" opacity=".9"/>
    <path d="M-6 12 Q-9 8 -6 4 M6 12 Q3 8 6 4" stroke="#a06044" stroke-width="1.45" fill="none"/>`
  );

  if (!near) {
    add(`PawShade${id}`, rect, `<path d="${pad}" fill="#6d3836"/>`);
  }

  const beans =
    "<g fill=\"#ef9587\" stroke=\"#cd6e69\" stroke-width=\".7\"><path d=\"M-8 6 Q-8 2 0 -1 Q7 0 8 6 C7 11 3 8 0 9 Q-8 10 -8 6\"/><ellipse cx=\"-10\" cy=\"-3\" rx=\"2.5\" ry=\"3\"/><ellipse cx=\"10\" cy=\"-3\" rx=\"2.5\" ry=\"3\"/><ellipse cx=\"0\" cy=\"-7\" rx=\"3\" ry=\"3.3\"/></g><ellipse cx=\"-2\" cy=\"3\" rx=\"1.8\" ry=\"1.1\" fill=\"#ffe7d4\"/>";

  add(`Pads${id}`, rect, beans);
}
