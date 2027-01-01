/** 结合工作区和其他桌宠的站位规划漫游路线。 */
import type {
  IPoint
} from "@/shared/utils/geometry";

import petRules from "../domain/petRules";
import overlaps from "../interaction/behavior/overlaps";
import catalog from "../species/catalog";
import type {
  IPet,
  TPetKind
} from "../types";
import planDestination from "./planDestination";
import planQuiet from "./planQuiet";
import planRun from "./planRun";

type TRoute = ReturnType<typeof planRun> & {
  minimumPeriod: number;
  preparation: number;
};

/**
 * 出发前检查停留位置，避免走到伙伴正上方长时间挡住菜单。
 * @param element 当前角色。
 * @param end 预计停留的归一化位置。
 * @returns 终点是否已被其他宠物占用。
 */
function occupied(element: HTMLElement, end: IPoint): boolean {
  const size = element.offsetWidth;

  const site = {
    x: end.x * (window.innerWidth - size) + size / 2,
    y: end.y * (window.innerHeight - size) + size / 2,
    size
  };

  const walkers = element.parentElement?.querySelectorAll("[data-pet-body]") ?? [];

  for (const other of walkers) {
    if (other === element) {
      continue;
    }

    const rect = other.getBoundingClientRect();

    if (overlaps(site, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      size: rect.width
    })) {
      return true;
    }
  }

  return false;
}

/**
 * 用当前工作区尺寸规划单段路线，并按物种调整速度。
 * @param element 位移容器。
 * @param kind 物种标识。
 * @param mode 当前漫游模式。
 * @param position 上次停下的位置。
 * @param anchor 安静漫游的返回位置。
 * @param target 可选的右键目标。
 * @returns 路线及耗时，没有散步空间时为空。
 */
export default function planRoaming(element: HTMLElement, kind: TPetKind, mode: IPet["roamingMode"], position: IPoint, anchor: number, target?: IPoint): TRoute | undefined {
  const width = window.innerWidth - element.offsetWidth;

  const height = window.innerHeight - element.offsetHeight;

  const path = target ? planDestination(element, target, width, height) : (mode === "quiet"
    ? planQuiet(kind, position, width, element.offsetWidth, anchor)
    : planRun(kind, position, width, height));

  if ((mode === "quiet" && path.end.x === position.x) || (!target && occupied(element, path.end))) {
    return;
  }

  const {
    period, stride
  } = catalog[kind].motion;

  // 将物种的完整步态周期换算成前进 0.6 个身位的毫秒数。散步比追赶目标更从容。
  const pace = target ? .4 : (mode === "quiet" ? .55 : .5);

  // 短距离追赶也给猫狗留出屈腕、跨步和落地的时间。
  const companion = catalog[kind].skeleton === "companion";

  const minimum = target ? 485 : (mode === "quiet" ? 660 : 550);

  return {
    ...path,
    preparation: companion ? 165 : 0,
    duration: path.duration / petRules.roamingSpeed[kind],
    minimumPeriod: Math.max(companion ? minimum : 0, period * 1000 * pace / stride)
  };
}
