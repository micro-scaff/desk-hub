import eyes from "../eyes.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 绘制探出的头颈、嘴角、眼窝和可换色额鳞。
 * @param rig 乌龟图集。
 * @returns {void} 无返回值。
 */
export default function head(rig: IArt): void {
  const {
    add
  } = rig;

  const neck = "M-34 -12 Q-21 -38 34 -20 Q40 12 24 30 Q8 43 -24 34 Q-42 19 -34 -12Z";

  const throat: TBox = [
    -42,
    -34,
    86,
    79
  ];

  add("Chest_Throat", throat, `<path d="${neck}" fill="url(#chest)"/>`);
  add("NeckLines", throat, `<path d="${neck}" stroke="#5a402e" stroke-width="3.2" fill="url(#ruff)"/>
    <path d="M-30 -3 Q12 18 35 2 M-27 14 Q8 32 29 14" stroke="#ab6542" stroke-width="1.6" opacity=".7" fill="none"/>
    <path d="M-20 22 Q1 34 16 25" stroke="url(#rim)" stroke-width="2.1" fill="none"/>`);
  const skull = "M-71 6 Q-74 -27 -53 -45 Q-31 -64 7 -63 Q48 -62 65 -35 Q76 -19 73 9 C75 44 38 58 2 58 C-39 58 -73 39 -71 6Z";

  const box: TBox = [
    -78,
    -69,
    158,
    132
  ];

  add("Base_Head", box, `<path d="${skull}" fill="url(#base)"/>`);
  const marks = {
    Spots: "M-30 -47 a6 5 0 1 0 .1 0 M-9 -39 a5 4 0 1 0 .1 0 M10 -55 a8 7 0 1 0 .1 0 M25 -47 a5 4 0 1 0 .1 0",
    Patch: "M-12 -52 Q-1 -60 11 -52 L14 -44 Q1 -31 -13 -44Z M-31 -45 Q-26 -51 -19 -50 L-16 -42 L-24 -38 L-31 -40Z M18 -50 Q30 -50 33 -42 L25 -38 L16 -43Z M-9 -34 Q0 -40 9 -34 Q0 -24 -9 -34",
    Stripes: "M-39 -49 Q-30 -46 -18 -30 Q-23 -46 -33 -53 M-9 -56 Q0 -20 8 -56 L2 -57 M24 -30 Q26 -46 34 -52 L42 -48"
  };

  for (const [
    type,
    mark
  ] of Object.entries(marks)) {
    add(`Ink_Scales${type}`, [
      -47,
      -64,
      94,
      42
    ], `<path d="${mark}" fill="url(#ink)" opacity=".7"/>`);
  }

  const jaw = "M-69 7 Q-51 30 -25 22 Q-13 19 -2 22 Q25 29 42 25 Q59 22 71 5 Q69 52 5 56 Q-59 56 -69 7";

  add("Chest_Jaw", [
    -74,
    -2,
    150,
    63
  ], `<path d="${jaw}" fill="url(#chest)"/>`);
  add("HeadLight", box, `<path d="${skull}" fill="url(#velvet)" stroke="#4c3b32" stroke-width="3.4"/>
    <path d="M-64 -11 C-60 -52 -19 -60 9 -57 Q54 -56 66 -19" stroke="url(#rim)" fill="none" stroke-width="2.4"/>
    <path d="M-61 18 Q-18 48 1 32 Q32 44 65 18 Q55 49 2 54 Q-49 52 -61 18" fill="url(#cream)" opacity=".58"/>
    <path d="M-41 38 Q-12 53 29 44 Q2 56 -41 38" fill="#fffedd" opacity=".61"/>
    <ellipse cx="-40" cy="-42" rx="11" ry="4" transform="rotate(-32 -40 -42)" fill="#fffbcf" opacity=".7"/>
    <circle cx="-54" cy="-31" r="3.2" fill="#fffbcf" opacity=".7"/>
    <path d="M-64 -9 Q-57 -27 -44 -24 Q-59 -18 -64 -9 M61 -16 Q52 -25 45 -25 Q57 -26 61 -16" fill="#edf3a2" opacity=".65"/>`);

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Cheek${side}`, [
      -21,
      -14,
      43,
      30
    ], `<ellipse rx="20" ry="12" fill="url(#blush)"/>
      <ellipse rx="2.8" ry="1.8" cx="7" cy="-1" fill="#fffacc"/>
      <ellipse rx="1.3" ry="1.1" cx="12" cy="-3" fill="#fffeda"/>`);
    add(`Brow${side}`, [
      -12,
      -6,
      24,
      13
    ], "<path d=\"M-9 1 Q-3 -6 9 2 Q0 -2 -9 1\" fill=\"#485330\"/>");
  }

  eyes(rig);
  add("Nostrils", [
    -12,
    4,
    24,
    15
  ], `<path d="M-8 10 Q-7 8 -6 11 M7 10 Q6 9 6 11" stroke="#537332" stroke-width="2.6" fill="none"/>
    <path d="M-4 6 Q-2 5 1 6" stroke="#fffebf" stroke-width="1.9" opacity=".82" fill="none"/>`);
  add("Mouth", [
    -18,
    -4,
    36,
    27
  ], `<path d="M-15 1 Q0 10 15 1 C12 25 -11 25 -15 1" fill="#662e36" stroke="#563029" stroke-width="2.35"/>
    <path d="M-9 11 Q-1 6 9 11 Q-1 22 -9 11" fill="url(#pink)"/>`);
  add("Smile", [
    -24,
    -7,
    48,
    19
  ], `<path d="M-18 -2 Q-15 1 -13 1 Q1 9 14 1 L18 -2" stroke="#583528" stroke-width="2.8" fill="none"/>
    <path d="M-20 1 Q-21 -3 -17 -4 M16 -4 Q20 -4 20 1" stroke="#724830" stroke-width="1.5" fill="none"/>`);
}
