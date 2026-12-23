import type Part from "./Part";
import sculpt from "./sculpt";

/**
 * 创建带有陶瓷厚边、浅色圈足和颗粒食物的碗。
 * @param root 角色根关节。
 * @returns 可单独控制可见性的食盆。
 */
export default function buildBowl(root: Part): Part {
  const bowl = root.joint(0.09, 0.221, 1.56);

  const base = bowl.oval("#ee8160", 0, 0, 0, 0.645, 0.219, 0.53, "bowl", 48);

  sculpt(base, p => {
    p.x *= 1 - 0.18 * p.y;
    p.z *= 1 - 0.18 * p.y;
  });
  bowl.oval("#ffddbb", 0, -0.143, 0, 0.578, 0.068, 0.505, "bowl", 48);
  bowl.oval("#ffe8c8", 0, 0.12, 0, 0.612, 0.117, 0.52, "bowl", 48);
  bowl.oval("#85442e", 0, 0.189, 0, 0.495, 0.068, 0.384);

  for (let i = 0;i < 10;i++) {
    const angle = i * 2.4;

    const r = 0.104 * Math.sqrt(i);

    bowl.oval(i % 2 ? "#a65c32" : "#db9149", r * Math.cos(angle), 0.258 - 0.085 * r, r * Math.sin(angle), 0.109, 0.073, 0.099, "coat", 16);
  }

  return bowl;
}
