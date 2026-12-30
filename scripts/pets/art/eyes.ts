import type {
  IArt,
  TBox
} from "./types.ts";

/**
 * 绘制圆眼、瞳仁与眼睑，底色独立供外观编辑器染色。
 * @param rig 当前宠物图集。
 * @param rig.add 按顺序添加图层。
 * @param outline 深色眼罩上衬托闭眼轮廓的底线。
 * @returns {void} 无返回值。
 */
export default function eyes({
  add
}: IArt, outline = ""): void {
  const box: TBox = [
    -22,
    -24,
    44,
    48
  ];

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Lids${side}`, box, `<ellipse ry="20.8" rx="18.7" cy=".5" fill="#fff7d3" opacity=".7"/>
    <ellipse ry="17.3" rx="15.4" stroke="#422430" stroke-width="3.2" fill="#fffbed"/>
    <path d="M-16 -3 C-13 -24 13 -24 16 -3" fill="none" stroke="#38212f" stroke-width="2.8"/>`);
    add(`Eyes_Iris${side}`, box, "<ellipse rx=\"13.7\" ry=\"16\" fill=\"url(#eyes)\"/>");
    add(`Glint${side}`, box, `<ellipse rx="13.7" ry="16" fill="url(#pupil)"/>
    <path d="M-12 5 Q-1 15 12 5 Q0 25 -12 5" fill="#ffe293" opacity=".51"/>
    <ellipse rx="9.5" ry="11.1" cy="-2" fill="#231b2a"/>
    <ellipse rx="12.7" ry="8.6" cy="-6.8" fill="url(#gloss)" opacity=".86"/>
    <ellipse cx="-5" cy="-7" rx="4.7" ry="5" fill="#fff"/>
    <circle cx="6.6" cy="5.7" r="2.3" fill="#fffce6"/>
    <circle cx="-3.6" cy="11" r="1.4" fill="#fff8cd"/><circle cx=".8" cy="12" r=".93" fill="#fff8cd"/>
    <path d="M-8 11 Q0 18 8 11 Q0 20 -8 11" fill="#fffcdc" opacity=".7"/>`);
    add(`Closed${side}`, box, `${outline}<path d="M-14 5 Q0 -8 14 5" stroke="#4e2c32" stroke-width="3.9" fill="none"/>`);
  }
}
