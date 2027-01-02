/** 读取各物种逐龄、逐视角的局部染色标注，将它们随动作写入图集。 */
import {
  readFileSync
} from "node:fs";
import {
  join
} from "node:path";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type IMaterial from "../../../model/appearance/IMaterial";
import type IActionSurface from "../../../model/rig/types/IActionSurface";

/**
 * 校验椭圆标注，禁止越界的中心、无效半径和缺失的角度。
 * @param marker 中心坐标、两个半径，躯干末尾还包含朝向。
 * @param body 是否校验躯干。
 * @returns 标注能否直接用于归一化纹理坐标。
 */
function valid(marker: unknown, body = false): boolean {
  return Array.isArray(marker) && marker.length === (body ? 5 : 4) && marker.every(point => {
    return Number.isFinite(point);
  }) &&
    marker[0] >= 0 && marker[0] <= 1 && marker[1] >= 0 && marker[1] <= 1 && marker[2] > 0 && marker[3] > 0;
}

/**
 * 逐姿势读取标注。空眼睛数组表示这一视角看不见虹膜。
 * @param dir 物种自己的制图目录。
 * @param stage 年龄行，从零开始。
 * @param slot 动作名或翻滚原画对应的编号。
 * @returns 可序列化的原画染色标注。
 */
export default function actionMaterial(dir: string, stage: IAvatarProps["stage"], slot: IActionSurface["action"] | `Roll${number}`): IMaterial {
  const path = join(dir, "materials.json");

  const stages: Partial<Record<string, IMaterial>>[] = JSON.parse(readFileSync(path, "utf8"));

  const part = stages[stage]?.[slot];

  if (!part || !valid(part.body, true) || !Array.isArray(part.eyes) || part.eyes.length > 2 || !Array.isArray(part.paws ?? [])) {
    throw new Error(`补绘标注缺失或无效 ${path} ${stage} ${slot}`);
  }

  const local = [
    ...part.eyes,
    ...part.paws ?? [],
    part.nose,
    part.tip,
    part.chest,
    part.belly
  ];

  if (local.some(region => {
    return region !== undefined && !valid(region);
  })) {
    throw new Error(`补绘染色区域越界 ${path} ${stage} ${slot}`);
  }

  return part;
}
