/** 依照原画部件坐标提取可换色区域和随躯干弯曲的斑纹蒙版。 */
import type ISurface from "../../../model/rig/types/ISurface";
import type ILandmarks from "../types/ILandmarks";
import type IPlate from "../types/IPlate";
import type TAddTile from "../types/TAddTile";

/**
 * 按透明度与肌理构建可独立染色的纹理，不更改底稿。
 * @param plate 已完成分件的画板。
 * @param plan 当前阶段标注。
 * @param add 加入图集的回调。
 * @returns {void} 无返回值。
 */
export default function pigment(plate: IPlate, plan: ILandmarks, add: TAddTile): void {
  const {
    pieces, size
  } = plate;

  const [
    cx,
    cy
  ] = plan.body;

  const [
    nx,
    ny
  ] = plan.head;

  /**
   * 根据选区函数裁出透明蒙版，保留原色纹理的高光。
   * @param bone 所属骨骼。
   * @param id 分色部件标识。
   * @param weight 返回覆盖率的局部采样函数。
   * @param type 蒙版和绘制方式。
   * @returns {void} 无返回值。
   */
  function mask(bone: string, id: string, weight: (x: number, y: number) => number, type: Pick<ISurface, "dye" | "pattern">): void {
    const src = pieces[bone];

    const out = Buffer.alloc(src.length);

    for (let i = 0; i < size * size; i++) {
      const n = 4 * i;

      if (src[n + 3] === 0) {
        continue;
      }

      const alpha = weight((i % size) / 2, Math.floor(i / size) / 2);

      if (alpha <= 0) {
        continue;
      }

      out.writeUInt32LE(src.readUInt32LE(n), n);

      if (type.pattern) {
        out[n] = Math.round(.65 * out[n]);
        out[n + 1] = Math.round(.52 * out[n + 1]);
        out[n + 2] = Math.round(.47 * out[n + 2]);
      }

      out[n + 3] *= Math.min(1, alpha);
    }

    add(id, bone, out, type);
  }

  mask("body", "Belly_Body", (_x, y) => {
    return (y - cy + 14) / 48;
  }, {
    dye: "belly"
  });
  mask("body", "Chest_Bib", (x, y) => {
    return 1.22 - Math.hypot(x - nx, y - ny - 20) / 85;
  }, {
    dye: "chest"
  });
  const tip = pieces.Tail ? "Tail" : (pieces.WingL ? "WingL" : "body");

  const [
    bx,
    by,
    tx,
    ty
  ] = plan.bones[tip] ?? [
    cx,
    cy,
    cx - 60,
    cy
  ];

  const length = Math.max(1, Math.hypot(tx - bx, ty - by));

  mask(tip, "Tip_End", (x, y) => {
    return 1.6 - Math.hypot(x - tx, y - ty) / (length * .41);
  }, {
    dye: "tip"
  });

  if (Object.keys(pieces).every(k => {
    return !(/^(?:Foot|[FH][LR])/u).test(k);
  })) {
    mask("body", "Paws_Scutes", (_x, y) => {
      return 1 - Math.abs(y - cy) / 54;
    }, {
      dye: "paws"
    });
  }

  for (const name of [
    "Stripes",
    "Spots",
    "Patch"
  ]) {
    mask("body", `Ink_${name}`, (x, y) => {
      const u = x - cx;

      const v = y - cy;

      const envelope = Math.min(1, (105 - Math.hypot(u, v * 1.3)) / 36);

      if (name === "Stripes") {
        return envelope * (Math.cos((u + .004 * v * v) * .19) - .42) * 2;
      }

      if (name === "Patch") {
        return envelope * (1 - Math.hypot(u + 21, v + 12) / 69);
      }

      return envelope * (Math.sin(u * .135) * Math.cos(v * .13) - .37) * 2;
    }, {
      pattern: name
    });
  }
}
