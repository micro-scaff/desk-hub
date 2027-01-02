/** 规划从当前显示位置到右键落点的路线。 */
import type IPoint from "../../types/geometry/IPoint";
import clamp from "../../utils/math/clamp";
import type planRun from "./planRun";

/**
 * 从合成器当前显示的位置直跑到右键目标，中心对准指针，靠边时保留完整角色。
 * @param element 正在漫游的宠物容器。
 * @param target 工作区内的右键坐标。
 * @param width 可移动宽度。
 * @param height 可移动高度。
 * @returns 与自动漫游共用步态时钟的路线。
 */
export default function planDestination(element: HTMLElement, target: IPoint, width: number, height: number): ReturnType<typeof planRun> {
  const rect = element.getBoundingClientRect();

  const normalize = (x: number, y: number): IPoint => {
    return {
      x: width > 0 ? clamp(x / width, 0, 1) : 0,
      y: height > 0 ? clamp(y / height, 0, 1) : 0
    };
  };

  const start = normalize(rect.left, rect.top);

  const end = normalize(target.x - element.offsetWidth / 2, target.y - element.offsetHeight / 2);

  const distance = Math.hypot((end.x - start.x) * width, (end.y - start.y) * height);

  return {
    end,
    facing: end.x >= start.x ? "right" : "left",
    duration: Math.max(80, distance / 0.32),
    points: [
      start,
      end
    ]
  };
}
