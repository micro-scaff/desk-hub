/** 紧凑裁出有内容的局部部件，将纹理坐标与逻辑骨架坐标一起保存。 */
import sharp from "sharp";

import detail from "./detail";
import type ILandmarks from "../types/ILandmarks";
import type IPlate from "../types/IPlate";
import type ITile from "../types/ITile";
import pigment from "../masks/pigment";
import type TAddTile from "../types/TAddTile";
import type TBox from "../types/TBox";

/**
 * 像素包围盒保留两像素滤波边，染色蒙版可低分辨率存储。
 * @param plate 含坐标变换的原画。
 * @param plan 单龄骨架。
 * @returns 按绘制顺序排列的纹理区块。
 */
export default function tiles(plate: IPlate, plan: ILandmarks): ITile[] {
  const {
    size, unit, origin, pieces, names
  } = plate;

  const entries: (ITile & {bone: string})[] = [];

  /**
   * 只收集有可见像素的部件。
   * @param id 图集名称。
   * @param bone 所属关节。
   * @param data 透明色板。
   * @param options 表情和换色映射。
   * @returns {void} 无返回值。
   */
  function add(id: string, bone: string, data: Buffer, options: Parameters<TAddTile>[3] = {}): void {
    let x0 = size;

    let x1 = 0;

    let y0 = size;

    let y1 = 0;

    let weight = 0;

    const rgb = [
      0,
      0,
      0
    ];

    for (let i = 0; i < size * size; i++) {
      if (data[i * 4 + 3] < 3) {
        continue;
      }

      const alpha = data[i * 4 + 3];

      weight += alpha;
      rgb[0] += data[i * 4] * alpha;
      rgb[1] += data[i * 4 + 1] * alpha;
      rgb[2] += data[i * 4 + 2] * alpha;
      x0 = Math.min(x0, i % size);
      x1 = Math.max(x1, i % size);
      y0 = Math.min(y0, Math.floor(i / size));
      y1 = Math.max(y1, Math.floor(i / size));
    }

    if (x0 > x1) {
      if (options.dye || options.pattern) {
        return;
      }

      throw new Error(`空白分件 ${id}`);
    }

    const left = Math.max(0, x0 - 2);

    const top = Math.max(0, y0 - 2);

    const width = Math.min(size, x1 + 3) - left;

    const height = Math.min(size, y1 + 3) - top;

    const ratio = options.pattern ? .36 : (options.dye ? .65 : 1);

    const box: TBox = [
      origin[0] + left * unit,
      origin[1] + top * unit,
      width * unit,
      height * unit
    ];

    entries.push({
      id,
      bone,
      box,
      ...options,
      tone: rgb.map(sum => {
        return Math.round(sum / weight);
      }),
      width: Math.max(4, Math.floor(width * ratio)),
      height: Math.max(4, Math.floor(height * ratio)),
      image: sharp(data, {
        raw: {
          width: size,
          height: size,
          channels: 4
        }
      }).extract({
        left,
        top,
        width,
        height
      })
    });
  }

  detail(plate, plan, add);
  pigment(plate, plan, add);

  for (const bone of names) {
    const data = pieces[bone];

    const leg = (/^(?:Foot|[FH][RL])/u).test(bone);

    const name = leg ? `Leg${bone}` : bone[0].toUpperCase() + bone.slice(1);

    add(`Base_${name}`, bone, data);

    if (!leg) {
      continue;
    }

    const [
      x,
      y,
      endX,
      endY
    ] = plan.bones[bone];

    const foot = Buffer.from(data);

    const length = Math.max(1, Math.hypot(endX - x, endY - y));

    for (let i = 0; i < size * size; i++) {

      const dx = (i % size) / 2 - endX;

      const dy = Math.floor(i / size) / 2 - endY;

      const d = (dx * (x - endX) + dy * (y - endY)) / length;

      foot[i * 4 + 3] *= Math.min(1, Math.max(0, (.43 * length - d) / 8));
    }

    add(`Paws_${bone.startsWith("Foot") ? bone : `Foot${bone}`}`, bone, foot, {
      dye: "paws"
    });
  }

  // 每个骨骼的主纹理先画，局部染色与睑缘随后贴合相同曲面。
  return entries.toSorted((a, b) => {
    return names.indexOf(a.bone) - names.indexOf(b.bone) || Number(b.id.startsWith("Base_")) - Number(a.id.startsWith("Base_"));
  });
}
