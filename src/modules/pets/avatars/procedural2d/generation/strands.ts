/**
 * 生成沿毛流分布的短绒。与花纹种子分开取样，避免换花色导致纹理跳动。
 * @param radius 覆盖本部件的局部半径。
 * @param shade 明暗层序号。
 * @returns 一次填充即可绘制的毛束集合。
 */
export default function strands(radius: number, shade: number): Path2D {
  let state = 1463 + shade * 3179;

  function next(): number {
    state = (state * 16_807) % 2_147_483_647;

    return state / 2_147_483_647;
  }

  const fibers = new Path2D();

  for (let index = 0; index < radius ** 2 / 11; index++) {
    const x = (next() * 2 - 1) * radius;

    const y = (next() * 2 - 1) * radius;

    const direction = Math.atan2(y + radius * 0.12, x * 1.3) + 0.6 * (next() - 0.5);

    const length = 1.5 + next() * 3;

    const dx = Math.cos(direction) * length;

    const dy = Math.sin(direction) * length;

    fibers.moveTo(x, y);
    fibers.quadraticCurveTo(x + dx * 0.65 - dy * 0.17, y + dy * 0.65 + dx * 0.17, x + dx, y + dy);
    fibers.quadraticCurveTo(x + dx * 0.6 + dy * 0.1, y + dy * 0.6 - dx * 0.1, x, y);
  }

  return fibers;
}
