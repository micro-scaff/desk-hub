import type {
  IPoint
} from "@/shared/utils/geometry";

import petRules from "../domain/petRules";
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

  if (mode === "quiet" && path.end.x === position.x) {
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
