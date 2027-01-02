/** 约束动作原画的肢体骨链和羽尖、尾巴、头部等自由末端。 */
import type IPart from "../types/IPart";
import type IActionSurface from "../types/IActionSurface";
import actionLeg from "./actionLeg";
import segment from "../joints/segment";

interface IBinding {
  weight: (x: number, y: number) => number;
  point: IPart["point"];
}

/**
 * 在脚掌附近查找原画轮廓下沿，排除相邻脚尖与透明列。
 * @param floor 自左到右的轮廓采样，范围为零到一。
 * @param u 物种在原画上标注的趾尖横坐标。
 * @param radius 掌部影响半径，按画幅宽度归一化。
 * @returns 足底纵坐标。
 */
function sole(floor: number[], u: number, radius: number): number {
  let y = 0;

  const reach = Math.max(.032, Math.min(.075, radius * .52));

  for (let i = 0; i < floor.length; i++) {
    if (Math.abs((i + .5) / floor.length - u) <= reach) {
      y = Math.max(y, floor[i]);
    }
  }

  return y;
}

/**
 * 将一条局部骨链绑定到连续曲面。支撑脚以地面为基准，悬空部件继承躯干方向。
 * @param surface 当前姿态的逻辑范围与足底轮廓。
 * @param parent 已投影的脊柱。
 * @param values 按物种给出的关节、半径、末端位移与弯曲。
 * @param foot 是否为需要地面约束的足端。
 * @returns 该骨链的投影与周围顶点的权重。
 */
export default function actionChain(surface: IActionSurface, parent: IPart["point"], values: number[], foot: boolean): IBinding {
  const [
    left,
    top,
    width,
    height
  ] = surface.box;

  const [
    a,
    b,
    c,
    d
  ] = values;

  const x = left + (foot ? b : a) * width;

  const y = top + (foot ? c : b) * height;

  const endX = left + (foot ? a : c) * width;

  const endY = top + (foot ? sole(surface.floor, a, d) : d) * height;

  const radius = Math.max(3, (foot ? d : values[4]) * width);

  const vx = endX - x;

  const vy = endY - y;

  const length = Math.max(1, vx * vx + vy * vy);

  const bone = [
    x,
    y,
    endX,
    endY
  ];

  const drive = foot ? actionLeg(parent, bone, radius, values.slice(4)) : values.slice(5);

  const point = segment(parent, bone, drive, foot);

  return {
    point,
    weight(px, py) {
      if (foot && (vy < .055 * height || endY < top + height * .68 || py <= y)) {
        return 0;
      }

      const dx = px - x;

      const dy = py - y;

      const t = Math.min(1, Math.max(0, (dx * vx + dy * vy) / length));

      const dist = (dx - t * vx) ** 2 + (dy - t * vy) ** 2;

      const core = foot ? .36 : .08;

      const reach = radius * (foot ? 1.14 + .74 * t : 1.2);

      const u = Math.min(1, Math.max(0, (1 - Math.sqrt(dist) / reach) / (1 - core)));

      const depth = foot ? Math.min(1, dy / (radius * .72)) : 1;

      return depth * u * u * (3 - 2 * u);
    }
  };
}
