import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const line = "#693831";

function paw({
  add
}: IArt, dog: boolean, id: string): void {
  const rect: TBox = [
    -22,
    -18,
    45,
    37
  ];

  // 脚背上沿留出绒毛，脚底用三条相接的弧线区分趾尖。
  const toes = "M-14 -7 C-22 3 -17 15 -7 13 Q0 16 7 13 C18 15 22 2 14 -7";

  const pad = `${toes} Q10 -12 5 -12 L7 -15 Q2 -15 -3 -12 L-2 -15 Q-10 -14 -14 -7Z`;

  const contour = `<path d="${toes} Q9 -13 5 -12 M-14 -7 Q-11 -12 -5 -13" fill="none" stroke="url(#rim${id})"`;

  const rim = `<linearGradient id="rim${id}" gradientUnits="userSpaceOnUse" x1="0" y1="-13" x2="0" y2="-7">
    <stop stop-color="${line}" stop-opacity=".16"/><stop offset="1" stop-color="${line}"/></linearGradient>`;

  add(`Paws_Foot${id}`, rect, `<path d="${pad}" fill="url(#paws)"/>`);
  add(
      `PawLight${id}`,
      rect,
      `${rim}<path d="${pad}" fill="url(#shade)"/>${contour} stroke-width="2.4"/>
    <path d="M-14 -5 Q-10 -11 -5 -10 L-8 -8 L-6 -8 Q-11 -7 -14 -3" fill="#fff" opacity=".74"/>
    <path d="M-7 13 Q-9 10 -6 6 Q-7 10 -5 13 M7 13 Q5 10 7 6 Q4 9 5 13" fill="#925341" opacity=".82"/>`
  );

  if (id.endsWith("R") && id !== "FrontFR") {
    add(`PawShade${id}`, rect, `<path d="${pad}" fill="#593139"/>`);
  }

  if (id === "FR") {
    return;
  }

  const sole = dog
    ? "M-8 6 Q-8 4 -5 2 C-1 -2 1 -2 5 2 Q12 9 5 10 Q0 8 -5 10 Q-9 10 -8 6"
    : "M-8 5 Q-8 2 -5 2 C-3 -2 3 -2 5 2 C11 3 9 11 4 9 Q0 11 -4 9 Q-9 11 -8 5";

  const beans = `<g fill="url(#pink)" stroke="#d37772" stroke-width=".6">
    <path d="${sole}"/>
    <ellipse cx="-10.8" cy="-1.6" rx="2.5" ry="3.3" transform="rotate(-27 -10.8 -1.6)"/>
    <ellipse cx="10.8" cy="-1.6" rx="2.5" ry="3.3" transform="rotate(27 10.8 -1.6)"/>
    <ellipse cx="-4" cy="-6.5" rx="2.9" ry="3.7"/><ellipse cx="4" cy="-6.5" rx="2.9" ry="3.7"/></g>
    <path d="M-4 4 Q-3 2 -1 2 M-5 -7h.1 M3 -7h.1 M-12 -2h.1 M10 -2h.1" stroke="#fff0da" stroke-width="1.6" fill="none" opacity=".78"/>`;

  add(`Pads${id === "FrontFR" ? "FR" : id}`, rect, beans);
}

/**
 * 分别绘制腿部、脚掌、肉垫和接触地面的投影。
 * @param rig 当前物种的骨骼和图层构造器。
 * @param dog 是否使用犬类脚掌。
 * @param id 前后与左右的足部代号。
 * @param behind 是否仅补绘侧身时由躯干遮挡的远侧前腿。
 * @returns {void} 无返回值。
 */
export default function leg(rig: IArt, dog: boolean, id: "FL" | "FR" | "HL" | "HR", behind = false): void {
  const {
    add
  } = rig;

  const near = id.endsWith("L");

  const fore = id.startsWith("F");

  const edge = fore
    ? "M17 5 C19 22 11 31 12 45 L13 60 Q0 68 -13 60 C-10 37 -19 29 -17 5"
    : "M18 5 C20 21 10 26 10 39 Q10 51 12 60 Q0 67 -12 60 C-10 40 -21 28 -18 5";

  const top = fore ? "C-17 -18 16 -18 17 5" : "C-16 -19 16 -19 18 5";

  const shape = edge + top;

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

  const contour = near ? `url(#taper${id})` : line;

  const taper = near ? `<linearGradient id="taper${id}" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="25">
    <stop stop-color="${line}" stop-opacity="0"/><stop offset="1" stop-color="${line}"/></linearGradient>` : "";

  const outline = `<path d="${near ? edge : shape}" fill="none" stroke="${contour}"`;

  // 侧面的肩髋埋入身体，沿毛流逐渐露出腿部底色。
  const mask = near ? `<linearGradient id="blend${id}" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="white" stop-opacity="0"/><stop offset=".18" stop-color="white"/></linearGradient>
    <mask id="root${id}"><path d="${shape}" fill="url(#blend${id})"/></mask>` : "";

  const feather = near ? ` mask="url(#root${id})"` : "";

  add(`Base_Leg${name}`, box, `${mask}<path d="${shape}" fill="url(#base)"${feather}/>`);
  add(
      `Shin${name}`,
      box,
      `${taper}<path d="${shape}" fill="url(#shade)" opacity=".65"${feather}/>${outline} stroke-width="2.2"/>${hairs(`leg${name}`, shape, box, x => {
        return 1.57 - 0.017 * x;
      })}
    <path d="M-11 33 Q-16 20 -12 9 L-12 17 L-9 12 Q-11 22 -8 25 L-12 22Z" fill="#fff5d5" opacity=".42"/>
    <path d="M15 15 Q8 36 8 47 L6 42 L9 56 L11 56 Q9 44 15 15" fill="#85392c" opacity=".15"/>
    ${near ? "" : `<path d="${shape}" fill="#6f373a" opacity="${behind || !fore ? ".21" : ".04"}"/>`}`
  );

  if (behind) {
    paw(rig, dog, id);

    return;
  }

  if (near) {
    const joint = fore ? `M-16 23 Q-18 16 -17 5 ${top} Q18 16 15 23` : `M-17 23 Q-20 15 -18 5 ${top} Q19 16 14 23`;

    add(`Joint${id}`, box, `<path d="${joint}" fill="none" stroke="${line}" stroke-width="2.2"/>`);
  }

  paw(rig, dog, id === "FR" ? "FrontFR" : id);
}
