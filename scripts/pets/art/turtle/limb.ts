import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 各肢的鳞片、趾甲和阴影共享腿部网格，远侧增加明暗对比。
 * @param rig 当前图集。
 * @param id 前后脚编号。
 * @returns {void} 无返回值。
 */
export default function limb(rig: IArt, id: string): void {
  const {
    add
  } = rig;

  const box: TBox = [
    -26,
    -16,
    56,
    80
  ];

  const shape = "M-19 0 C-15 -16 15 -17 19 -1 Q21 10 17 24 L21 33 Q29 53 16 54 Q9 59 2 56 Q-8 60 -17 54 Q-27 48 -20 32 Q-15 22 -19 0Z";

  add(`Paws_Foot${id}`, box, `<path d="${shape}" fill="url(#paws)"/>`);
  add(`FootDetails${id}`, box, `<path d="${shape}" fill="url(#shade)" stroke="#533f2e" stroke-width="3.2"/>
    <path d="M-19 21 Q-6 28 15 18 Q11 26 -2 25 Q-15 27 -19 21" fill="#315d38" opacity=".34"/>
    <path d="M-15 31 Q-11 24 -4 31 L-5 36 L-12 37Z M-1 30 L4 27 L11 31 L6 36 L-1 36Z M-7 40 L0 37 L5 40 L3 45 L-5 44Z" fill="#487549" opacity=".49"/>
    <path d="M-17 35 Q-21 42 -16 45 M-3 31l2 -1 M10 39l3 -1" stroke="#fffedb" stroke-width="2.3" fill="none" opacity=".72"/>
    <path d="M-16 54 Q-16 45 -10 46 Q-6 49 -6 56 Q-10 58 -16 54 M-2 56 Q0 43 6 48 Q10 51 9 57 Q3 60 -2 56 M12 55 Q13 42 19 46 Q23 48 21 54 Q17 57 12 55" stroke="#704735" stroke-width="1.7" fill="#fff0c4"/>
    ${id.endsWith("R") ? `<path d="${shape}" fill="#392939" opacity=".23"/>` : ""}`);
}
