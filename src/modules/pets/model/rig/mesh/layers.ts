/** 在创建网格缓冲区前校验物种、阶段和每层贴图的采样范围。 */
import type ISurface from "../types/ISurface";
import type IPart from "../types/IPart";

interface ILayer extends ISurface {
  tone?: number[];
  frame: number[];
}

interface IAtlas {
  kind: string;
  stage: number;
  size: number;
  layers: ILayer[];
}

/**
 * 拒绝空矩形、无穷值和缺少分量的数组。
 * @param value 需要验证的范围。
 * @returns 是否为可采样的矩形。
 */
function rectangle(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 4 && value.every(item => {
    return Number.isFinite(item);
  }) && value[2] > 0 && value[3] > 0;
}

/**
 * 检查纹理坐标是否能在主图和等比降级纹理上正确取样。
 * @param frame 图集内的像素区域。
 * @param size 主纹理边长。
 * @returns 是否完全在图集范围内。
 */
function inside(frame: number[], size: number): boolean {
  return rectangle(frame) && frame[0] >= 0 && frame[1] >= 0 && frame[0] + frame[2] <= size && frame[1] + frame[3] <= size;
}

/**
 * 验证重心与轮廓顶点的局部坐标。
 * @param pair 相对于画幅的归一化坐标。
 * @returns 是否为有效点。
 */
function coordinate(pair: number[]): boolean {
  return Array.isArray(pair) && pair.length === 2 && pair.every(value => {
    return Number.isFinite(value) && value >= 0 && value <= 1;
  });
}

/**
 * 校验离线清单，拒绝缺失、重复、错物种及越界的部件。
 * @param data 图集清单。
 * @param kind 所需物种。
 * @param rig 绑定的部件表。
 * @param stage 当前物种请求的成长阶段。
 * @returns 按照遮挡关系排好的图层。
 */
export default function layers(data: unknown, kind: string, rig: Record<string, IPart>, stage: number): ILayer[] {
  const atlas = data as IAtlas;

  const expected = new Set(Object.keys(rig));

  if (atlas?.kind !== kind || atlas.stage !== stage || atlas.size !== 2048 || !Array.isArray(atlas.layers) || atlas.layers.length !== expected.size) {
    throw new Error("宠物图集不匹配");
  }

  for (const {
    id, box, frame, views
  } of atlas.layers) {
    if (
      !expected.delete(id) ||
      !rectangle(box) ||
      !inside(frame, atlas.size) ||
      box.some(value => {
        return Math.abs(value) > 256;
      })
    ) {
      throw new Error(`无效的宠物部件 ${id}`);
    }

    if (id === "Base_ActionRoll" && (!Array.isArray(views) || views.length !== 6 || views.some(view => {
      return !rectangle(view.box) || !inside(view.frame, atlas.size) || !coordinate(view.center)
        || !Array.isArray(view.hull) || view.hull.length < 3 || view.hull.some(point => {
        return !coordinate(point);
      })
        || !view.material?.body || view.tone?.length !== 3;
    }))) {
      throw new Error("翻滚分镜不完整或坐标无效");
    }
  }

  return atlas.layers;
}
