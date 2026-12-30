import type IPart from "./IPart";

interface ILayer {
  id: string;
  box: number[];
  frame: number[];
}

interface IAtlas {
  kind: string;
  size: number;
  layers: ILayer[];
}

function rectangle(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 4 && value.every(item => {
    return Number.isFinite(item);
  }) && value[2] > 0 && value[3] > 0;
}

/**
 * 校验离线清单，拒绝缺失、重复、错物种及越界的部件。
 * @param data 图集清单。
 * @param kind 所需物种。
 * @param rig 绑定的部件表。
 * @returns 按照遮挡关系排好的图层。
 */
export default function layers(data: unknown, kind: string, rig: Record<string, IPart>): ILayer[] {
  const atlas = data as IAtlas;

  const expected = new Set(Object.keys(rig));

  if (atlas?.kind !== kind || atlas.size !== 2048 || !Array.isArray(atlas.layers) || atlas.layers.length !== expected.size) {
    throw new Error("宠物图集不匹配");
  }

  for (const {
    id, box, frame
  } of atlas.layers) {
    if (
      !expected.delete(id) ||
      !rectangle(box) ||
      !rectangle(frame) ||
      frame[0] < 0 ||
      frame[1] < 0 ||
      frame[0] + frame[2] > atlas.size ||
      frame[1] + frame[3] > atlas.size ||
      box.some(value => {
        return Math.abs(value) > 256;
      })
    ) {
      throw new Error(`无效的宠物部件 ${id}`);
    }
  }

  return atlas.layers;
}
