import type TPetDefinition from "@/modules/pets/species/TPetDefinition";

import shadow from "../shadow.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import fur from "../fur.ts";
import head from "./head.ts";
import props from "./props.ts";

function limb({
  add
}: IArt, id: string, spiny: boolean): void {
  const far = id === "HR" || id === "FR";

  const shape = id.startsWith("H") ? "M-17 1 Q-18 -18 -2 -18 Q18 -18 17 1 Q18 11 12 22 L12 36 Q2 44 -12 37 L-12 26 Q-18 16 -17 1Z" : "M-14 0 Q-17 -19 1 -18 Q19 -18 15 2 L12 34 Q10 45 -11 37Z";

  const box: TBox = [
    -21,
    -23,
    42,
    68
  ];

  add(`Base_Leg${id}`, box, `<path d="${shape}" fill="url(#base)"/>`);
  add(`Shin${id}`, box, `<linearGradient id="joint${id}" x2="0" y2="1"><stop stop-color="#643538" stop-opacity="${far ? 1 : .24}"/><stop offset=".36" stop-color="#643538"/></linearGradient>
    <path d="${shape}" stroke="url(#joint${id})" stroke-width="2.6" fill="url(#shade)"/>
    ${far ? `<path d="${shape}" fill="#562b36" opacity=".22"/>` : ""}`);
  const pad = spiny ? "M-16 2 Q-17 -6 -9 -8 Q-6 -14 2 -10 Q17 -12 16 3 Q15 13 3 10 Q-4 14 -9 10 Q-16 11 -16 2" : "M-17 1 Q-16 -12 0 -11 Q18 -12 19 6 Q20 11 11 10 Q3 13 -1 10 Q-20 15 -17 1";

  add(`Paws_Foot${id}`, [
    -22,
    -16,
    44,
    32
  ], `<path d="${pad}" fill="url(#paws)"/>`);
  add(`Digits${id}`, [
    -22,
    -16,
    44,
    32
  ], `<path d="${pad}" stroke="#5d3337" stroke-width="2.7" fill="url(#shade)"/>
    <path d="M-6 10 Q-8 5 -4 1 L-3 10 M7 10 Q4 6 8 2 L10 10" fill="#5d3337" opacity=".8"/>
    <path d="M-12 -2 Q-9 -9 1 -7 Q-5 -6 -12 -2" fill="#fff4db" opacity=".78"/>
    ${far ? `<path d="${pad}" fill="#562b36" opacity=".22"/>` : ""}`);
}

/**
 * 沿背部弧线铺开错位的多排软刺，刺尖单独上色，蜷缩前后保持同一纹理。
 * @param rig 图层记录器。
 * @returns {void} 无返回值。
 */
function mantle(rig: IArt): void {
  const box: TBox = [
    -105,
    -101,
    210,
    201
  ];

  let outline = "";

  let tips = "";

  let texture = "";

  const point = (angle: number, r: number): string => {
    return `${(Math.cos(angle) * r).toFixed(2)} ${(Math.sin(angle) * r * .97).toFixed(2)}`;
  };

  for (let band = 0; band < 6; band++) {
    const count = 29 - band * 4;

    const arc = 2 * Math.PI / count;

    const radius = 91 - 13 * band;

    for (let i = 0; i < count; i++) {
      const a = (i + .4 * (band % 2)) * arc;

      const length = radius + 4 * Math.sin(7 * a + band);

      if (!band) {
        outline += `${i ? "L" : "M"}${point(a - .5 * arc, 85)} Q${point(a - .2 * arc, length + 8)} ${point(a + .11 * arc, length + 3)} Q${point(a + .23 * arc, length + 4)} ${point(a + .5 * arc, 85)} `;
      }

      const quill = `M${point(a - .43 * arc, radius - 10)} Q${point(a - .12 * arc, length + 2)} ${point(a + .13 * arc, length)} Q${point(a + .3 * arc, length)} ${point(a + .39 * arc, radius - 9)} Q${point(a + .08 * arc, radius - 5)} ${point(a - .43 * arc, radius - 10)}`;

      tips += quill;
      texture += `M${point(a - .38 * arc, radius - 11)} Q${point(a + .04 * arc, radius - 8)} ${point(a + .24 * arc, radius - 3)} Q${point(a + .3 * arc, radius - 9)} ${point(a + .4 * arc, radius - 12)}`;
    }
  }

  rig.add("Base_Quills", box, `<path d="${outline}Z" fill="url(#base)"/>`);
  rig.add("Tip_Quills", box, `<path d="${tips}" fill="url(#tip)" opacity=".8"/>`);
  rig.add("QuillLight", box, `<path d="${texture}" fill="#602431" opacity=".32"/><path d="${outline}Z" fill="url(#shade)" stroke="#573136" stroke-width="3"/><path d="${tips}" fill="url(#rim)" opacity=".7"/>`);
}

/**
 * 依次绘制软刺、短毛、面部与互动道具。
 * @param rig 图层收集器。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt, pet: TPetDefinition<"burrow">): void {
  const {
    anatomy, motion
  } = pet;

  const spiny = anatomy === "hedgehog";

  const {
    add
  } = rig;

  shadow(add, "Shadow", 105, 12);
  limb(rig, "HR", spiny);
  limb(rig, "FR", spiny);

  if (spiny) {
    mantle(rig);
  }

  const body = "M-75 -5 Q-68 -64 -8 -62 Q65 -69 75 -11 C90 47 45 57 -1 56 C-47 58 -87 52 -75 -5Z";

  const box: TBox = [
    -85,
    -70,
    170,
    136
  ];

  add("Base_Body", box, `<path d="${body}" fill="url(#base)"/>`);
  add("Belly_Body", box, "<path d=\"M-48 2 C-48 -42 48 -47 58 -2 Q75 48 13 54 C-55 58 -55 33 -48 2\" fill=\"url(#belly)\"/>");
  add("BodyLight", box, `<path d="${body}" stroke="#653235" stroke-width="3" fill="url(#shade)"/>${fur("coat", body, box, (x, y) => {
    return Math.atan2(y + 50, x - 28);
  })}`);
  limb(rig, "HL", spiny);
  limb(rig, "FrontFR", spiny);
  limb(rig, "FL", spiny);
  head(rig, spiny);
  props(rig, motion);
}
