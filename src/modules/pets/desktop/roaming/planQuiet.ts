/** 沿当前高度安排安静漫游的下一段行程。 */
import type IPoint from "../../types/geometry/IPoint";
import type {
  TPetKind
} from "../../types";
import initialPosition from "./initialPosition";
import type planRun from "./planRun";

/**
 * 默认沿底边往返，拖放后沿落点高度朝空闲较多的一侧散步。
 * @param kind 决定初始停留位置。
 * @param start 上次落脚点。
 * @param width 可移动宽度。
 * @param size 宠物容器宽度。
 * @param anchor 散步后返回的水平位置。
 * @returns 最长两个身位的水平路线。
 */
export default function planQuiet(kind: TPetKind, start: IPoint, width: number, size: number, anchor = initialPosition(kind, width + size, 0).x): ReturnType<typeof planRun> {
  const distance = Math.min(Math.max(0, (width - size) / 2), size * (0.8 + Math.random() * 0.8));

  const step = distance / Math.max(1, width);

  const end = {
    x: start.x === anchor ? anchor + (anchor < 0.5 ? step : -step) : anchor,
    y: start.y
  };

  return {
    end,
    facing: end.x > start.x ? "right" : "left",
    duration: Math.max(1000, Math.abs(end.x - start.x) * width / 0.1),
    points: [
      start,
      end
    ]
  };
}
