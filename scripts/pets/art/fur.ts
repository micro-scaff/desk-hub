import type {
  TBox
} from "./types.ts";

/**
 * 沿局部毛流生成细密的明暗短笔触。裁切、阴影与底毛共享网格，转头时不会在轮廓外游移。
 * @param id 裁切路径的唯一名称。
 * @param d 毛色轮廓。
 * @param box 纹理局部边界。
 * @param flow 毛流方向函数，结果以弧度表示。
 * @returns 供原画图集使用的透明笔触层。
 */
export default function fur(id: string, d: string, box: TBox, flow: (x: number, y: number) => number): string {
  let seed = 1729;

  const random = (): number => {
    seed = (seed * 16_807) % 2_147_483_647;

    return seed / 2_147_483_647;
  };

  const [
    left,
    top,
    width,
    height
  ] = box;

  const paths = [
    "",
    ""
  ];

  const point = (x: number, y: number): string => {
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };

  for (let i = 0; i < width * height * 0.115; i++) {
    const x = left + random() * width;

    const y = top + random() * height;

    const a = flow(x, y) + (random() - 0.5) * 0.62;

    const length = 0.7 + random() ** 3 * 4.7;

    const dx = Math.cos(a) * length;

    const dy = Math.sin(a) * length;

    const thickness = 0.12 + random() * 0.52;

    const mx = x + dx * 0.42;

    const my = y + dy * 0.42;

    const nx = Math.sin(a) * thickness;

    const ny = -Math.cos(a) * thickness;

    paths[i % 2] += `M${point(x, y)} Q${point(mx + nx, my + ny)} ${point(x + dx, y + dy)} Q${point(mx - nx, my - ny)} ${point(x, y)}Z`;
  }

  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
    <g clip-path="url(#${id})"><path d="${paths[0]}" fill="#fffbcc" opacity=".35"/><path d="${paths[1]}" fill="#7a392d" opacity=".17"/></g>`;
}
