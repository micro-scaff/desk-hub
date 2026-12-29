import type Painter from "./Painter";

/**
 * 绘制朝向观众的脚掌与肉垫，供后脚和睡觉时蜷起的前爪复用。
 * @param p 当前角色的绘制器。
 * @returns {void} 绘制在当前脚踝的局部坐标内。
 */
export default function drawPad(p: Painter): void {
  p.fur("M-17 15 C-15 -10 23 -17 23 8 Q23 30 6 32 Q-16 35 -17 15Z", "", () => {
    p.glow(-5, 14, 23, 21, "#d7a88165");
    p.paint("M-7 21 Q-8 17 -4 15 Q-2 8 3 12 Q13 11 13 18 Q12 23 6 22 Q3 25 -3 24 Q-6 24 -7 21", "#d68178");
    p.oval(2, 15, 4, 2.4, "#ffb2a6");
    p.oval(0, 5, 2.5, 3, "#e49387");
    p.oval(8, 3, 2.7, 3.2, "#e49387");
    p.oval(15, 6, 2.5, 3, "#e49387");
  }, 36, p.coat.paws || p.coat.base);
}
