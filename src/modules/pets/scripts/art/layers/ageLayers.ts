/** 由物种分层原稿和分龄比例生成独立纹理，关节原点和透明边距保持不变。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type ILayer from "../types/ILayer";
import type TBox from "../types/TBox";

type TScale = readonly [number, number, number];

interface IStage {
  eyes: TScale;
  eyelids: TScale;
  ears: TScale;
  torso: TScale;
  tail: TScale;
}

/**
 * 同一关节的底色、纹路、眼睑和高光必须共用变换。
 * @param id 透明图层名。
 * @param profile 物种的三阶段比例。
 * @param stage 当前年龄。
 * @returns 沿美术坐标横轴和纵轴的比例。
 */
function ratios(id: string, profile: IStage, stage: IAvatarProps["stage"]): [number, number] {
  if ((/^(?:Eyes_Iris|Glint|Lids|Closed|Spark|Lash)[LR]$/u).test(id)) {
    return [
      profile.eyes[stage],
      profile.eyelids[stage]
    ];
  }

  if ((/Ear|Silk|Crown|Plume|Quill|_Wing|_Cover|_Primary|Feathers/u).test(id)) {
    const ear = profile.ears[stage];

    return [
      Math.sqrt(ear),
      ear
    ];
  }

  if ((/Tail|Tip_Cap|Ink_Rings/u).test(id)) {
    const tail = profile.tail[stage];

    return [
      tail,
      Math.sqrt(tail)
    ];
  }

  if ((/^(?:Base_Body|Belly_Body|Belly_Tummy|BodyLight|BodyShine|Fur|Torso|Scutes|RimShine|Ink_Back.*|.*Dome.*|.*Coil.*)$/u).test(id)) {
    const body = profile.torso[stage];

    return [
      body,
      1 + .36 * (body - 1)
    ];
  }

  return [
    1,
    1
  ];
}

/**
 * 读取受版本控制的本地 SVG 符号，不读取用户输入或外部资源。
 * @param source 单一物种的矢量图层文件。
 * @param profile 本物种的特征比例。
 * @param stage 当前年龄。
 * @returns 已按原稿遮挡顺序排列的所有分件。
 */
export default function ageLayers(source: string, profile: IStage, stage: IAvatarProps["stage"]): ILayer[] {
  const layers: ILayer[] = [];

  const symbols = source.matchAll(/<symbol id="(\w+)" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/gu);

  for (const [
    , id,
    bounds,
    svg
  ] of symbols) {
    const box = bounds.split(" ").map(Number) as TBox;

    if (box.length !== 4 || box.some(value => {
      return !Number.isFinite(value);
    })) {
      throw new Error(`分件 ${id} 的局部坐标无效`);
    }

    const [
      sx,
      sy
    ] = ratios(id, profile, stage);

    // 增长的耳尖与尾端一起扩展局部画幅，避免纹理采样切掉毛边。
    const x = Math.max(1, sx);

    const y = Math.max(1, sy);

    const left = Math.min(box[0], box[0] * x);

    const top = Math.min(box[1], box[1] * y);

    const right = box[0] + box[2];

    const bottom = box[1] + box[3];

    layers.push({
      id,
      box: [
        left,
        top,
        Math.max(right, right * x) - left,
        Math.max(bottom, bottom * y) - top
      ],
      svg: `<g transform="scale(${sx} ${sy})">${svg}</g>`
    });
  }

  if (layers.length === 0 || layers.length !== source.split("<symbol ").length - 1) {
    throw new Error("分层原稿格式有误，无法完整读取所有图层");
  }

  return layers;
}
