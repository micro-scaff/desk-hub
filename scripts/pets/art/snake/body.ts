import shadow from "../shadow.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 用连续底色和成排的腹鳞表现蛇身。躯干、尾尖和颈部在盘起时前后交叠。
 * @param rig 分层图集。
 * @param rig.add 添加本地坐标内的图层。
 * @returns {void} 无返回值。
 */
export default function body({
  add
}: IArt): void {
  const line = "#523337";

  shadow(add, "Shadow", 112, 14, 2);
  const tube: TBox = [
    -5,
    -33,
    181,
    66
  ];

  const d = "M2 -2 C3 -29 37 -27 80 -27 C131 -27 166 -32 168 -4 C172 25 139 27 87 27 C35 27 0 27 2 -2Z";

  shadow(add, "ChinShadow", 49, 10);
  add("GlideOutline", tube, `<path d="${d}" fill="${line}" stroke="${line}" stroke-width="6.4"/>`);
  const tail: TBox = [
    -6,
    -26,
    94,
    52
  ];

  const arc = "M83 -22 Q34 -20 1 -4 Q-6 0 1 5 Q45 22 83 22Z";

  add("Base_Tail", tail, `<path d="${arc}" fill="url(#base)"/>`);
  add("Tip_Cap", tail, "<path d=\"M1 -4 Q14 -10 27 -12 Q17 0 27 14 L1 5 Q-5 1 1 -4\" fill=\"url(#tip)\"/>");
  add("TailLight", tail, `<path d="${arc}" fill="url(#shade)" stroke="${line}" stroke-width="3"/>
  <path d="M10 -4 L18 -7 M35 -10 Q28 -1 34 10 M44 -11 Q38 0 43 11" fill="none" stroke="#fff9c5" stroke-width="3" opacity=".8"/>`);
  const back: TBox = [
    -92,
    -33,
    184,
    66
  ];

  add("Base_Coil", back, `<ellipse rx="87" ry="30" stroke="${line}" fill="url(#base)" stroke-width="3"/>`);
  add("CoilLight", back, "<ellipse rx=\"86\" ry=\"29\" fill=\"url(#velvet)\"/><path d=\"M-77 -7 Q-61 -24 -19 -24\" stroke=\"#fff9da\" stroke-width=\"4\" opacity=\".6\" fill=\"none\"/>");

  const neck: TBox = [
    -36,
    -5,
    72,
    124
  ];

  const spine = "M-24 0 Q-21 49 -30 88 Q-36 115 1 114 Q36 115 30 88 Q21 49 24 0Z";

  add("Base_Neck", neck, `<path d="${spine}" fill="url(#base)"/>`);
  add("Chest_Throat", neck, "<path d=\"M-17 12 Q-12 46 -19 85 Q-22 111 7 110 Q33 106 24 74 L18 14Z\" fill=\"url(#chest)\"/>");
  add("NeckLight", neck, `<path d="${spine}" fill="url(#shade)" stroke="${line}" stroke-width="3.2"/>
    <path d="M-15 49 Q2 56 20 50 M-17 64 Q0 71 21 64 M-19 80 Q3 86 24 80 M-17 96 Q4 102 23 95" fill="none" stroke="#ae7440" opacity=".54" stroke-width="1.8"/>`);

  add("Base_Body", tube, `<path d="${d}" fill="url(#base)"/>`);
  add("Belly_Body", tube, "<path d=\"M5 6 Q85 25 166 6 Q163 28 86 27 Q18 27 5 6\" fill=\"url(#belly)\"/>");
  add("Paws_Scutes", tube, `<g fill="url(#paws)">${Array.from({
    length: 7
  }, (_value, i) => {
    return `<path transform="translate(${20 + 21 * i},-6)" d="M-7 0 Q-2 -2 0 -7 Q2 -2 7 0 Q2 2 0 7 Q-2 2 -7 0"/>`;
  }).join("")}</g>`);

  const markings = {
    Spots: "<circle r=\"4.6\" cy=\"-14\"/><circle cy=\"4\" r=\"2.8\"/>",
    Stripes: "<path d=\"M-6 -23 Q-5 -4 6 5 L3 -23Z\"/>",
    Patch: "<ellipse cy=\"-10\" rx=\"9\" ry=\"12\"/>"
  };

  for (const [
    type,
    mark
  ] of Object.entries(markings)) {
    add(`Ink_Back${type}`, tube, `<g fill="url(#ink)">${Array.from({
      length: 6
    }, (_value, i) => {
      return `<g transform="translate(${31 + 21 * i},0)">${mark}</g>`;
    }).join("")}</g>`);
  }

  const light = `<path d="${d}" fill="url(#shade)"/>
    <path d="M10 -9 Q23 -23 43 -21 M53 -21 h9 M128 -20 Q150 -21 159 -10" stroke="#fffed9" stroke-width="4" fill="none" opacity=".69"/>
    <path d="M29 12 l3 9 M46 14 l3 10 M64 15 l2 9 M84 16 v9 M104 15 l-2 9 M123 15 l-3 9 M141 12 l-4 10" stroke="#aa713d" fill="none" opacity=".55" stroke-width="1.6"/>`;

  add("BodyLight", tube, `${light}<path d="${d}" fill="none" stroke="${line}" stroke-width="3.3"/>`);
  add("GlideLight", tube, light);
}
