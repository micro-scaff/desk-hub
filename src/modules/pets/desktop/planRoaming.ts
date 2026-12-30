import type {
  IPoint
} from "@/shared/utils/geometry";

import petRules from "../domain/petRules";
import type {
  IPet,
  TPetKind
} from "../types";
import planDestination from "./planDestination";
import planQuiet from "./planQuiet";
import planRun from "./planRun";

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
export default function planRoaming(element: HTMLElement, kind: TPetKind, mode: IPet["roamingMode"], position: IPoint, anchor: number, target?: IPoint): ReturnType<typeof planRun> | undefined {
  const width = window.innerWidth - element.offsetWidth;

  const height = window.innerHeight - element.offsetHeight;

  const path = target ? planDestination(element, target, width, height) : (mode === "quiet"
    ? planQuiet(kind, position, width, element.offsetWidth, anchor)
    : planRun(kind, position, width, height));

  if (mode === "quiet" && path.end.x === position.x) {
    return;
  }

  path.duration /= petRules.roamingSpeed[kind];

  return path;
}
