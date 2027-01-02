/** 限制补绘网格内侧的挤压，防止翼根、脚腕在急转时翻面。 */

/**
 * 沿原画的局部横轴和纵轴复原受挤压的三角形，保持三个顶点的重心不变。
 * @param vertices 当前帧的交错网格缓冲。
 * @param a 第一个顶点的缓冲下标。
 * @param b 第二个顶点的缓冲下标。
 * @param c 第三个顶点的缓冲下标。
 * @param width 当前三角形横边的有向长度。
 * @param height 有向高度。
 * @returns 当前三角形是否需要校正。
 */
function constrain(vertices: Float32Array, a: number, b: number, c: number, width: number, height: number): boolean {
  const bx = vertices[b] - vertices[a];

  const by = vertices[b + 1] - vertices[a + 1];

  const cx = vertices[c] - vertices[a];

  const cy = vertices[c + 1] - vertices[a + 1];

  const ratio = (bx * cy - by * cx) / (width * height);

  if (ratio >= .36) {
    return false;
  }

  const weight = Math.min(.62, .08 + (.36 - ratio) * .84);

  const x = (bx + cx - width) * weight / 3;

  const y = (by + cy - height) * weight / 3;

  vertices[a] += x;
  vertices[a + 1] += y;
  vertices[b] += x + (width - bx) * weight;
  vertices[b + 1] += y - by * weight;
  vertices[c] += x - cx * weight;
  vertices[c + 1] += y + (height - cy) * weight;

  return true;
}

/**
 * 按装配时的网格拓扑遍历活动图层，避免图层排序影响约束次序。
 * @param vertices 投影后的顶点缓冲。
 * @param offset 当前动作的第一个顶点。
 * @param columns 水平网格数。
 * @param rows 垂直网格数。
 * @param box 原画局部矩形。
 * @param left 是否朝左。
 * @returns {void} 无返回值。
 */
export default function relaxAction(vertices: Float32Array, offset: number, columns: number, rows: number, box: number[], left: boolean): void {
  const width = box[2] / columns;

  const height = box[3] / rows;

  const stride = (columns + 1) * 8;

  let x0 = 0;

  let x1 = columns;

  let y0 = 0;

  let y1 = rows;

  // 高密度染色网格把挤压传递到更多相邻小格。只重算上一轮受影响的部分及其邻格。
  for (let pass = 0; pass < 80; pass++) {
    let leftEdge = columns;

    let rightEdge = 0;

    let top = rows;

    let bottom = 0;

    for (let row = y0; row < y1; row++) {
      let a = (offset + x0) * 8 + row * stride;

      for (let column = x0; column < x1; column++) {
        const b = a + stride;

        const upper = constrain(vertices, a, a + 8, b, width, height);

        const lower = constrain(vertices, b + 8, b, a + 8, -width, -height);

        if (upper || lower) {
          leftEdge = Math.min(leftEdge, column);
          rightEdge = Math.max(rightEdge, column + 1);
          top = Math.min(top, row);
          bottom = row + 1;
        }

        a += 8;
      }
    }

    if (!bottom) {
      break;
    }

    x0 = Math.max(0, leftEdge - 1);
    x1 = Math.min(columns, rightEdge + 1);
    y0 = Math.max(0, top - 1);
    y1 = Math.min(rows, bottom + 1);
  }

  // 校正后再镜像，避免浮点误差改变逐格松弛的迭代路径。
  if (left) {
    const end = offset + (columns + 1) * (rows + 1);

    for (let i = offset; i < end; i++) {
      vertices[i * 8] = 256 - vertices[i * 8];
    }
  }
}
