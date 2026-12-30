import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 按初级飞羽、次级飞羽、覆羽分层叠放，翼尖独立染色。
 * @param art 当前图集。
 * @param art.add 按顺序添加图层。
 * @param side 近翼、远翼或展翅时在身体后方的远翼。
 * @returns {void} 无返回值。
 */
export default function wing({
  add
}: IArt, side: string): void {
  const box: TBox = [
    -18,
    -14,
    65,
    113
  ];

  const main = "M-11 16 C-7 -21 27 -15 34 15 Q46 39 40 77 Q38 89 30 75 Q29 103 18 85 Q10 94 8 79 Q1 87 0 70 Q-7 77 -9 55 Q-14 37 -11 16Z";

  const second = "M-9 20 Q13 -8 31 16 Q43 46 40 76 Q37 86 30 72 Q30 99 19 83 Q10 90 8 77 Q0 83 1 68 Q-5 73 -7 55Z";

  const tips = "M2 55 Q9 61 11 52 Q20 64 24 54 Q34 62 39 47 L40 77 Q38 86 30 73 Q30 101 18 84 Q10 91 8 77 Q2 83 1 69Z";

  const scallop = "M-10 17 C-6 -19 24 -15 33 12 Q39 34 28 31 Q29 46 17 38 Q12 53 6 41 Q-3 54 -6 38 Q-11 42 -10 17";

  add(`Base_Wing${side}`, box, `<path d="${main}" fill="url(#base)"/>`);
  add(`Ink_Feathers${side}`, box, `<path d="${second}" fill="url(#ink)"/>`);
  add(`Tip_Primary${side}`, box, `<path d="${tips}" fill="url(#tip)"/>`);
  add(`Base_Cover${side}`, box, `<path d="${scallop}" fill="url(#base)"/>`);
  add(`Feathers${side}`, box, `<path d="${main}" fill="url(#shade)" stroke="#483036" stroke-width="2.9"/>
    <path d="${scallop}" fill="url(#velvet)" stroke="#3a4042" opacity=".71" stroke-width="1.7"/>
    <path d="M-8 39 Q-3 49 3 43 Q9 57 15 40 Q27 46 29 32 Q36 30 36 17 Q44 36 28 37 Q24 53 15 47 Q11 61 2 50 Q-7 54 -8 39" fill="#203946" opacity=".44"/>
    <path d="M-2 20 Q5 5 14 15 Q16 8 24 17 Q18 -5 8 2 Q0 5 -2 20 M6 24 Q12 36 15 24 Q18 20 24 27 L17 23 Q12 36 6 24 M21 11 Q28 14 31 23 Q25 20 21 11" fill="#fff4bf" opacity=".48"/>
    <path d="M31 44 Q33 64 30 76 M19 55 Q23 68 18 85 M7 53 Q10 64 8 79 M-2 50 Q1 58 0 70" fill="none" stroke="#353346" stroke-width="1.65" opacity=".88"/>
    <path d="M2 48 Q4 61 4 67 M13 54 Q17 70 13 76 M24 47 Q29 68 24 78 M35 37 Q39 55 36 68" fill="none" stroke="#b6f2ec" opacity=".46" stroke-width="2"/>
    <path d="M1 -3 Q20 -17 28 4 M5 24 Q8 43 13 32 M20 33 Q25 37 24 29" fill="none" stroke="url(#rim)" stroke-width="2.4"/>`);
}
