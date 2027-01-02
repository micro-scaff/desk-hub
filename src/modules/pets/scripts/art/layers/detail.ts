/** 将原画眼窝、虹膜及嘴部活动区域绑定到同一头部局部坐标。 */
import type ILandmarks from "../types/ILandmarks";
import type IPlate from "../types/IPlate";
import type TAddTile from "../types/TAddTile";

/**
 * 按局部椭圆坐标处理画板中的一个像素。
 * @param k 像素在透明画板上的字节偏移。
 * @param u 沿椭圆横轴的归一化位置。
 * @param v 沿椭圆纵轴的归一化位置。
 * @param d 相对椭圆中心的归一化距离平方。
 * @param c 倾角余弦。
 * @param s 倾角正弦。
 * @returns {void} 无返回值。
 */
type TVisit = (k: number, u: number, v: number, d: number, c: number, s: number) => void;

/**
 * 只访问局部椭圆，保留每只眼睛的不对称透视角。
 * @param plate 原画和像素单位。
 * @param orbit 中心、半宽、半高、眼角倾角。
 * @param visit 每个眼窝像素的回调。
 * @returns {void} 无返回值。
 */
function oval(plate: IPlate, orbit: ILandmarks["eyes"][number], visit: TVisit): void {
  const [
    cx,
    cy,
    rx,
    ry,
    angle = 0
  ] = orbit;

  const c = Math.cos(angle * Math.PI / 180);

  const s = Math.sin(angle * Math.PI / 180);

  const pad = Math.ceil(2 * Math.max(rx, ry)) + 2;

  for (let y = Math.max(0, Math.floor(2 * cy) - pad); y < Math.min(plate.size, 2 * cy + pad); y++) {
    for (let x = Math.max(0, Math.floor(2 * cx) - pad); x < Math.min(plate.size, 2 * cx + pad); x++) {
      const dx = x * .5 - cx;

      const dy = y * .5 - cy;

      const u = (c * dx + s * dy) / rx;

      const v = (c * dy - s * dx) / ry;

      const d = u * u + v * v;

      if (d <= 1) {
        visit(4 * (x + y * plate.size), u, v, d, c, s);
      }
    }
  }
}

/**
 * 用眼窝上下两侧本来的毛色延展闭眼区域。睫线只在眼睛合拢时淡入。
 * @param plate 原画画板。
 * @param plan 当前年龄的标注。
 * @param add 提交待装箱的局部纹理。
 * @returns {void} 无返回值。
 */
export default function detail(plate: IPlate, plan: ILandmarks, add: TAddTile): void {
  const {
    size, pieces, pixels
  } = plate;

  const face = pieces.head;

  for (const [
    i,
    raw
  ] of plan.eyes.entries()) {
    const [
      x,
      y,
      w,
      h,
      a
    ] = raw;

    const orbit: ILandmarks["eyes"][number] = [
      x,
      y,
      1.21 * w,
      h * 1.28,
      a
    ];

    const eye = Buffer.alloc(pixels.length);

    const lash = Buffer.alloc(pixels.length);

    const id = i === 0 ? "L" : "R";

    oval(plate, orbit, (k, u, v, d, c, s) => {
      if (face[k + 3] === 0) {
        return;
      }

      eye.writeUInt32LE(face.readUInt32LE(k), k);
      eye[k + 3] *= Math.min(1, (1 - d) * 9);

      const arc = .17 - .42 * u * u;

      const opacity = Math.min(1, Math.max(0, 1.6 - Math.abs(v - arc) * 6)) * Math.max(0, Math.min(1, (1 - Math.abs(u)) * 6));

      lash.writeUInt32LE(0x23_31_42, k);
      lash[k + 3] = opacity * 220;

      const edge = v < arc ? -1 : 1;

      const shift = (edge * (1.08 - .32 * u * u) - v) * orbit[3] * 2;

      const near = k + 4 * (Math.round(shift * c) * size - Math.round(shift * s));

      const other = k - 4 * (Math.round(edge * h * 3 * c) * size - Math.round(edge * h * 3 * s));

      const sample = pixels[near + 3] > 80 ? near : other;

      for (let j = 0; j < 3; j++) {
        if (pixels[sample + 3] > 80) {
          face[k + j] = pixels[sample + j];
        }
      }
    });
    add(`Eyes_Iris${id}`, "head", eye, {
      eye: i
    });
    add(`Closed${id}`, "head", lash, {
      lid: i
    });
  }

  const [
    x,
    y,
    width,
    a = 0
  ] = plan.mouth;

  const nose = Buffer.alloc(pixels.length);

  const mouth = Buffer.alloc(pixels.length);

  oval(plate, [
    x,
    y - width * .62,
    width * 1.13,
    width,
    a
  ], (k, _u, _v, d) => {
    nose.writeUInt32LE(face.readUInt32LE(k), k);
    nose[k + 3] *= Math.min(1, (1 - d) * 3);
  });
  oval(plate, [
    x,
    y,
    width * .83,
    Math.max(2, width * .38),
    a
  ], (k, _u, v, d) => {
    mouth.writeUInt32LE(v > .2 ? 0x80_7B_CC : 0x38_34_5C, k);
    mouth[k + 3] = 225 * Math.min(1, (1 - d) * 5);
  });
  add("Nose_Muzzle", "head", nose, {
    dye: "nose"
  });
  add("Mouth", "head", mouth, {
    jaw: true
  });
}
