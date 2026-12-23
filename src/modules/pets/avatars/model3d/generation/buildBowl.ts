import type Part from "./Part";

/**
 * 创建跟随当前角色朝向的食盆。
 * @param root 角色根关节。
 * @returns 可单独控制可见性的食盆。
 */
export default function buildBowl(root: Part): Part {
  const bowl = root.joint(0.3, 0.22, 1.27);

  bowl.oval("#ff846b", [
    0,
    0,
    0
  ], [
    0.63,
    0.24,
    0.53
  ]);
  bowl.oval("#ffe1bd", [
    0,
    0.15,
    0
  ], [
    0.62,
    0.094,
    0.5
  ]);
  bowl.oval("#98503c", [
    0,
    0.206,
    0
  ], [
    0.53,
    0.059,
    0.42
  ]);

  return bowl;
}
