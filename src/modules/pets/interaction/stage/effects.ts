/** 桌宠姿势的局部弹跳、滚动、倾斜和落地关键帧。 */
const effects = {
  bounce: [
    "none",
    "translateY(-14%) rotate(4deg)",
    "scale(1.08,.92)",
    "none"
  ],
  shake: [
    "none",
    "rotate(-7deg)",
    "rotate(7deg)",
    "rotate(-6deg)",
    "rotate(5deg)",
    "none"
  ],
  roll: [
    "rotate(0deg)",
    "rotate(360deg)"
  ],
  nod: [
    "none",
    "translateY(5%) scaleY(.93)",
    "none"
  ],
  sway: [
    "none",
    "rotate(-9deg)",
    "rotate(9deg)",
    "none"
  ],
  flip: [
    "none",
    "rotate(-25deg)",
    "rotate(-154deg)",
    "rotate(-165deg)",
    "rotate(-30deg)",
    "none"
  ],
  peek: [
    "none",
    "rotate(9deg)",
    "rotate(9deg)",
    "none"
  ],
  squash: [
    "none",
    "scale(1.13,.82)",
    "scale(.96,1.06)",
    "none"
  ]
};

export default effects;
