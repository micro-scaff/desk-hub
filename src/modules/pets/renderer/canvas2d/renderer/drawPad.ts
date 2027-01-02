/** 绘制脚掌底面和肉垫细节。 */
import type Painter from "./Painter";

/**
 * 绘制朝向观众的脚掌与肉垫，供后脚和睡觉时蜷起的前爪复用。
 * @param p 当前角色的绘制器。
 * @returns {void} 绘制在当前脚踝的局部坐标内。
 */
export default function drawPad(p: Painter): void {
  p.fur("M-17 15 C-15 -10 23 -17 23 8 Q23 30 6 32 Q-16 35 -17 15Z", "", () => {
    p.glow(-7, 18, 23, 21, "#d7a88186");
    p.glow(5, 22, 17, 10, "#c169565e");
    p.paint(
        "M-7 21 Q-8 17 -4 15 Q-2 8 3 12 Q13 11 13 18 Q12 23 6 22 Q3 25 -3 24 Q-6 24 -7 21",
        p.wash(3, 11, 5, 24, "#ffb2a6", "#ec9186", "#c56a66")
    );
    p.oval(0, 15, 2.6, 1.6, "#ffd2bfda");
    p.line("M-11 8 Q-7 1 -4 0 M13 27 L16 24", "#fffdf4ce", 1.6);

    const toes = p.wash(0, 1, 0, 8, "#ffb6a4", "#ec948a", "#cf6d67");

    p.oval(0, 5, 2.7, 3.2, toes);
    p.oval(8, 3, 2.9, 3.4, toes);
    p.oval(15, 6, 2.6, 3, toes);
    p.oval(-0.8, 4, 1, 0.9, "#ffdbce");
    p.oval(7.2, 1.9, 1, 0.9, "#ffdbce");
    p.oval(14.3, 5, 1, 0.9, "#ffdbce");
  }, 36, p.coat.paws || p.coat.base);
}
