/** 狗狗的头部和垂耳绘制。 */
import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const line = "#603638";

/**
 * 绘制一侧垂耳的底色和毛流。
 * @param rig 图层收集器。
 * @param rig.add 创建一个可独立变形的图层。
 * @param s 左右镜像方向。
 * @returns {void} 无返回值。
 */
function ear({
  add
}: IArt, s: -1 | 1): void {
  const side = s < 0 ? "L" : "R";

  const tip = "M26 -43 Q40 -62 58 -55 C79 -50 91 -18 89 5 Q89 16 82 20 L84 14 Q80 30 68 29 Q62 35 52 26 Q44 24 43 13 L46 17 C44 -9 36 -33 26 -43Z";

  const cut = `<path d="M27 -43 Q46 -38 55 -3 L50 -11 Q56 18 64 23 Q49 18 46 2 Q39 -27 27 -43" fill="#511f31" opacity=".36"/>
    <path d="M44 -51 C70 -58 88 -18 84 1 Q81 -23 68 -33 L71 -26 Q59 -43 44 -51" fill="#ffebbf" opacity=".37"/>
    <path d="M56 -45 Q76 -37 81 -12 Q72 -33 61 -35 L65 -35Z M82 4 Q79 17 71 19 Q75 17 76 9 L77 13Z" fill="#ffdfa3" opacity=".58"/>
    <path d="M62 -19 Q73 5 63 15 Q67 10 62 2 L65 5Z M50 -27 Q57 -23 58 -9 L55 -14Z M70 23 Q58 24 53 13 Q56 27 70 23" fill="#5e2630" opacity=".36"/>
    <path d="M47 19 Q55 30 64 26 M70 25 Q79 22 80 13" fill="none" stroke="#ffca87" opacity=".42" stroke-width="1.6"/>`;

  const box: TBox = [
    19,
    -65,
    75,
    104
  ];

  add(
      `Ink_Ear${side}`,
      box,
      `<path d="${tip}" fill="url(#ink)"/>`
  );
  add(
      `Silk${side}`,
      box,
      `<path d="${tip}" fill="url(#shade)" stroke="${line}" stroke-width="3"/>${cut}${hairs(`silk${side}`, tip, box, (x, y) => {
        return 1.58 + y * 0.012 - (x - 68) * 0.009;
      })}`
  );
}

/**
 * 绘制耳朵、头部轮廓、额纹和分区脸颊。
 * @param rig 图层收集器。
 * @returns {void} 无返回值。
 */
export default function head(rig: IArt): void {
  const {
    add
  } = rig;

  const shape = "M-78 4 C-77 -31 -50 -57 -14 -58 Q-5 -63 6 -62 L2 -59 Q13 -62 23 -56 Q74 -49 77 5 L78 19 Q78 36 60 45 L62 45 Q49 58 12 60 C-30 63 -57 52 -67 41 L-64 41 Q-83 31 -78 4Z";

  const box: TBox = [
    -91,
    -66,
    182,
    131
  ];

  // 描边单独留在光影层，切换深色或冷色毛发时保留轮廓本色。
  add("Base_Head", box, `<path d="${shape}" fill="url(#base)"/>`);
  const fleece = hairs("cheekMask", shape, box, (x, y) => {
    return Math.atan2(y + 39, x * 0.81);
  });

  const marks = {
    Stripes:
      "M-12 -55 Q-1 -47 10 -56 Q6 -23 1 -23 Q-3 -21 -6 -40 L-7 -37Z M-43 -45 Q-22 -9 -23 -53Z M21 -53 Q19 -13 42 -46Z M-74 5 Q-38 3 -73 17Z M-75 21 Q-35 11 -69 31Z M73 5 Q40 3 71 17Z M74 21 Q39 11 68 31Z",
    Patch: "M-73 4 Q-72 -43 -8 -55 Q-6 -28 -17 -8 L-18 -12 Q-39 17 -73 14Z M8 -55 Q69 -45 72 15 Q44 12 30 1 L30 6 Q5 -12 8 -55",
    Spots:
      "M-56 -25 a15 12 -40 1 0 30 -6 a15 12 -40 1 0 -30 6 M13 -38 a9 8 0 1 0 18 0 a9 8 0 1 0 -18 0 M39 -23 a11 10 0 1 0 22 0 a11 10 0 1 0 -22 0 M-15 -38 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0"
  };

  for (const [
    type,
    d
  ] of Object.entries(marks)) {
    add(`Ink_Forehead${type}`, box, `<path d="${d}" fill="url(#ink)"/>`);
  }

  // 鼻梁白斑和下颌随视线偏转，轮廓和鬓毛仍固定在头骨上。
  const bridge = "Q-9 -6 -9 -31 L-6 -26 Q-7 -48 1 -55 Q6 -48 7 -37 L10 -41 Q8 -11 16 8";

  add("Chin", [
    -77,
    -59,
    154,
    121
  ], `<path d="M-72 30 Q-60 35 -50 32 L-55 29 Q-29 31 -16 13 ${bridge} Q30 32 55 29 L50 32 Q62 35 72 30 Q55 58 1 59 Q-52 58 -72 30Z" fill="url(#cream)"/>`);

  const fur = `<path fill="#fff7d5" opacity=".59" d="M-66 -15 Q-57 -41 -24 -50 L-31 -44 L-17 -47 Q-35 -40 -43 -29 L-41 -34 Q-54 -30 -66 -15 M29 -45 Q51 -40 62 -21 L48 -32 L52 -25 Q41 -37 29 -45"/>
    <path d="M-58 -23 Q-51 -37 -36 -40 L-42 -35 L-36 -36 L-56 -20 L-49 -30Z M15 -51 Q21 -51 25 -42 L21 -45 L24 -39 Q18 -43 15 -51" fill="#fff8df" opacity=".55"/>
    <path d="M-63 38 Q-46 53 -26 51 L-32 48 Q-11 56 8 51 Q28 53 46 45 Q18 63 -28 55 Q-53 50 -63 38" fill="#fffef5" opacity=".64"/>`;

  add("Sheen", box, `<path d="${shape}" fill="url(#velvet)" stroke="${line}" stroke-width="3.2"/>
    <path d="${shape}" transform="scale(.965 .948)" stroke-width="1.6" fill="none" stroke="url(#rim)"/>${fur}${fleece}`);

  for (const s of [
    -1,
    1
  ]) {
    const side = s < 0 ? "L" : "R";

    add(`Tuft${side}`, [
      45,
      6,
      38,
      34
    ], "<path d=\"M60 10 Q72 12 79 18 L73 18 L81 27 L73 26 L77 32 L57 36 L65 32 L48 29 Q62 29 68 25 L58 24 L69 21Z\" fill=\"#fff8df\" opacity=\".47\"/>");
  }

  for (const s of [
    -1,
    1
  ] as const) {
    ear(rig, s);
  }
}
