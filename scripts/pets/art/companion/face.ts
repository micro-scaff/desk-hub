import type {
  IArt,
  TBox
} from "../types.ts";

function eye({
  add
}: IArt, dog: boolean, s: -1 | 1): void {
  const side = s < 0 ? "L" : "R";

  const box: TBox = [
    -21,
    -22,
    42,
    45
  ];

  const shape = "M-14 -1 C-14 -23 14 -23 14 -1 C14 10 9 16 0 16 C-10 16 -14 10 -14 -1Z";

  const flick = dog ? "" : `<path transform="scale(${s} 1)" d="M8 -15 Q14 -9 19 -14 Q18 -7 13 -6Z" fill="#39202a"/>`;

  add(
      `Lash${side}`,
      box,
      `<path d="${shape}" stroke="#8d452c" stroke-width="7" fill="none" opacity=".16"/>
    <path d="${shape}" stroke="#492732" stroke-width="4.2" fill="#fff8e8"/>
    <path d="M-15 -4 C-14 -24 14 -24 15 -4" fill="none" stroke="#39202a" stroke-width="3"/>${flick}
    <path d="M-10 15 Q-1 21 10 15 Q-1 24 -10 15" fill="#fff3dd" opacity=".84"/>`
  );
  add(`Eyes_Iris${side}`, box, "<ellipse rx=\"12.8\" ry=\"15.4\" cy=\"-1\" fill=\"url(#eyes)\"/>");
  add(
      `Spark${side}`,
      box,
      `<ellipse rx="12.8" ry="15.4" cy="-1" fill="url(#pupil)"/>
    <path d="M-12 3 Q0 12 12 3 Q10 14 0 14 Q-9 14 -12 3" fill="${dog ? "#ffbf6a" : "#80ffca"}" opacity=".5"/>
    <ellipse rx="${dog ? 9.5 : 8.4}" ry="11.1" cy="-2.6" fill="#231c29"/>
    <ellipse rx="11.7" ry="8.1" cy="-6" fill="url(#gloss)" opacity=".81"/>
    <path d="M-10 8 Q-2 16 9 8 Q0 18 -10 8" fill="#fffbc3" opacity=".65"/>
    <ellipse cx="-5.2" cy="-8.1" rx="4.2" ry="4.8" fill="#fff"/>
    <circle cx="6" cy="5" r="2.2" fill="#fffbe9"/>
    <circle cx="-2.5" cy="11" r="1.1" fill="#fffce2"/>
    <circle cx="1.8" cy="10.9" r=".7" fill="white"/>`
  );
  add(`Closed${side}`, box, `<path d="M-14 5 Q-2 -8 14 5" fill="none" stroke="#522b30" stroke-width="3.5"/>
    <path d="M-13 5 Q-2 -6 12 5 Q-1 -3 -13 5" fill="#ffe1c2" opacity=".47"/>`);

  if (dog) {
    add(`Biscuit${side}`, [
      -16,
      -32,
      32,
      17
    ], `<path d="M-10 -23 Q-6 -33 4 -28 Q13 -21 4 -20 Q-9 -17 -10 -23" fill="url(#cream)"/>
      <path d="M-6 -24 Q-2 -28 4 -25 Q-2 -26 -6 -24" fill="white"/>`);
  }

  add(`Brow${side}`, [
    -15,
    -31,
    30,
    17
  ], "<path d=\"M-9 -23 Q-4 -31 9 -23 Q-1 -26 -9 -23\" fill=\"#75372d\" opacity=\".75\"/>");
}

/**
 * 将眼睑、瞳孔、高光和口鼻拆成独立图层。
 * @param rig 图层收集器。
 * @param dog 是否使用犬类体形。
 * @returns {void} 无返回值。
 */
export default function face(rig: IArt, dog: boolean): void {
  const {
    add
  } = rig;

  const blush = `<ellipse cx="42" cy="16" rx="22" ry="11" fill="url(#blush)"/>
    <ellipse cx="47" cy="15" rx="2.5" ry="1.5" fill="#fff7d9"/>
    <circle cx="52" cy="13.5" r="1.1" fill="#fff7d9"/>`;

  add("Cheeks", [
    -65,
    3,
    130,
    26
  ], `${blush}<g transform="scale(-1 1)">${blush}</g>`);

  for (const s of [
    -1,
    1
  ] as const) {
    eye(rig, dog, s);
  }

  const muzzle = dog
    ? "M-22 19 C-21 9 -10 1 0 1 C10 1 21 9 22 19 Q22 30 12 31 Q0 39 -12 31 Q-22 30 -22 19Z"
    : "M-23 19 Q-20 3 0 5 Q21 3 23 19 Q24 29 10 28 Q-1 33 -11 28 Q-23 29 -23 19Z";

  add("Bib", [
    -32,
    -8,
    64,
    49
  ], `<ellipse cx="0" cy="23" rx="29" ry="16" fill="url(#shadow)" opacity=".38"/>
    <path d="${muzzle}" fill="#fffaee"/><path d="${muzzle}" fill="url(#gloss)" opacity=".17"/>`);
  add("Mouth", [
    -16,
    13,
    32,
    26
  ], `<path d="M-12 17 Q-7 20 0 16 Q7 20 12 17 C11 41 -11 41 -12 17" fill="#652431"/>
    <path d="M-7 30 Q0 24 7 30 Q0 38 -7 30" fill="#cf585e"/>`);
  add(
      "Tongue",
      [
        -14,
        14,
        28,
        36
      ],
      `<path d="M-8 24 Q0 20 8 24 C13 53 -13 53 -8 24" fill="url(#pink)" stroke="#9f3748" stroke-width="1.4"/>
    <path d="M0 24 Q1 28 0 33" stroke="#c45660" fill="none" stroke-width="1.5"/>
    <ellipse cx="-3" cy="37" rx="2.1" ry="1.2" fill="#fff" opacity=".55"/>`
  );
  const nose = dog ? "M-10 8 C-10 0 10 0 10 8 Q9 14 0 15 Q-9 14 -10 8" : "M-6 9 Q-7 5 0 5 Q7 5 6 9 Q3 14 0 14 Q-3 14 -6 9";

  add("Nose_Button", [
    -13,
    0,
    26,
    20
  ], `<path d="${nose}" stroke="#522735" stroke-width="2.2" fill="url(#nose)"/>
    <path d="${nose}" fill="url(#gloss)" stroke="#522735" stroke-width=".6"/>`);
  add(
      "Smile",
      [
        -23,
        0,
        46,
        30
      ],
      `<ellipse cx="-2" cy="${dog ? 6 : 8}" rx="2.6" ry="1.15" fill="#fff4eb"/>
    <path d="M0 15 V17 M-12 16 Q-8 23 0 17 Q8 23 12 16" stroke="#5d2f2e" fill="none" stroke-width="2.3"/>
    <path d="M-18 13h.1 M-15 11h.1 M16 13h.1 M18 11h.1" stroke="#a55543" stroke-width="1.4" opacity=".57"/>`
  );

  if (!dog) {
    for (const s of [
      -1,
      1
    ]) {
      add(
          s < 0 ? "WhiskerL" : "WhiskerR",
          [
            30,
            9,
            63,
            28
          ],
          "<path d=\"M37 18 Q59 9 92 12 Q59 11 38 19Z M37 22 Q61 20 89 29 Q57 21 37 23Z M35 25 Q53 27 66 35 Q53 29 35 26Z\" fill=\"#7c4132\" stroke=\"#7c4132\" stroke-width=\".38\" opacity=\".85\"/>"
      );
    }
  }
}
