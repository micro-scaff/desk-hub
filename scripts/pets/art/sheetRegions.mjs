/** 沿动作原画的透明缝隙分配像素归属，保留不规则排布的耳尖、尾尖和羽毛。 */

/**
 * 沿八邻域标记轮廓。只有面积达到单格 3% 的连通区域才可能是一只完整角色。
 * @param alpha 输入画板的透明度平面。
 * @param width 每行像素数。
 * @param threshold 用于分离互相接近的细毛和脚趾的阈值。
 * @param count 原画约定的姿态总数。
 * @returns 连通域、逐像素归属表及可复用队列。
 */
function regions(alpha, width, threshold, count) {
  const labels = new Int32Array(alpha.length);

  const queue = new Int32Array(alpha.length);

  const parts = [];

  let end = 0;

  /**
   * 将一个未访问的实体像素并入当前轮廓。
   * @param q 可能与轮廓相邻的像素下标。
   * @param id 当前连通区域编号。
   * @returns {void} 无返回值。
   */
  function include(q, id) {
    if (labels[q] !== 0 || alpha[q] < threshold) {
      return;
    }

    labels[q] = id;
    queue[end++] = q;
  }

  for (let i = 0; i < alpha.length; i++) {
    if (labels[i] !== 0 || alpha[i] < threshold) {
      continue;
    }

    const id = i + 1;

    queue[0] = i;
    labels[i] = id;
    end = 1;

    let sx = 0;

    let sy = 0;

    for (let head = 0; head < end; head++) {
      const p = queue[head];

      const x = p % width;

      sx += x;
      sy += Math.floor(p / width);

      for (let row = p - width; row <= p + width; row += width) {
        const start = x === 0 ? row : row - 1;

        const last = x + 1 === width ? row : row + 1;

        for (let q = start; q <= last; q++) {
          include(q, id);
        }
      }
    }

    if (end > .03 * alpha.length / count) {
      parts.push({
        id,
        x: sx / end,
        y: sy / end
      });
    }
  }

  return {
    labels,
    queue,
    parts
  };
}

/**
 * 从每个实体向外同时延展窄边。相邻角色的低透明度毛尖只归属最近的实体。
 * @param mask 标记轮廓时产生的连通域表。
 * @param width 画板宽度。
 * @param alpha 画板透明度。
 * @returns 每个像素的分件索引及各自的像素包围盒。
 */
function fringe(mask, width, alpha) {
  const {
    labels, queue, parts
  } = mask;

  const ids = new Map();

  for (const [
    index,
    part
  ] of parts.entries()) {
    ids.set(part.id, index + 1);
    part.left = width;
    part.right = 0;
    part.top = alpha.length;
    part.bottom = 0;
  }

  let end = 0;

  for (let i = 0; i < labels.length; i++) {
    labels[i] = ids.get(labels[i]) ?? 0;

    if (labels[i] !== 0) {
      queue[end++] = i;
    }
  }

  let limit = end;

  let depth = 0;

  for (let head = 0; head < end; head++) {
    if (head === limit) {
      depth++;
      limit = end;
    }

    const p = queue[head];

    const x = p % width;

    const y = Math.floor(p / width);

    const part = parts[labels[p] - 1];

    if (alpha[p] > 2) {
      part.left = Math.min(x, part.left);
      part.top = Math.min(y, part.top);
      part.right = Math.max(x, part.right);
      part.bottom = Math.max(y, part.bottom);
    }

    if (depth < 8) {
      enqueue(p - width, labels[p]);
      enqueue(p + width, labels[p]);

      if (x) {
        enqueue(p - 1, labels[p]);
      }

      if (x + 1 < width) {
        enqueue(p + 1, labels[p]);
      }
    }
  }

  /**
   * 邻接区域允许越过一两像素的空隙，以包含断续的绒毛和高光。
   * @param next 邻点的像素下标。
   * @param id 所属动作格。
   * @returns {void} 无返回值。
   */
  function enqueue(next, id) {
    if (labels[next] !== 0) {
      return;
    }

    labels[next] = id;
    queue[end++] = next;
  }

  return {
    labels,
    parts
  };
}

/**
 * 按画板方向把主体排列成三行。常规四动作列数固定，翻滚允许不同年龄的视角数量不同。
 * @param parts 连通区域及重心。
 * @param height 整张画板的高度。
 * @param columns 指定的每行列数，零表示按画面自动识别。
 * @returns 行优先顺序的主体列表，无效排版返回空数组。
 */
function rowsOf(parts, height, columns) {
  const rows = [
    [],
    [],
    []
  ];

  const byHeight = parts.toSorted((a, b) => {
    return a.y - b.y;
  });

  for (const [
    i,
    part
  ] of byHeight.entries()) {
    const row = columns ? Math.floor(i / columns) : Math.floor(part.y * 3 / height);

    rows[row]?.push(part);
  }

  if (rows.some(row => {
    return columns ? row.length !== columns : row.length < 4 || row.length > 8;
  })) {
    return [];
  }

  return rows.map(row => {
    return row.toSorted((a, b) => {
      return a.x - b.x;
    });
  });
}

/**
 * 按实体重心先分年龄行再分动作列。相邻细毛相连时尝试更实的轮廓。
 * @param pixels 已解码的四通道画板。
 * @param width 画板宽度。
 * @param columns 每行的动作数，传零时按三行相互独立的翻滚序列解析。
 * @param source 原画文件位置，供异常定位。
 * @returns 逐像素归属表、各年龄列数和按行优先排列的姿态范围。
 */
export default function sheetRegions(pixels, width, columns, source) {
  const alpha = new Uint8Array(pixels.length / 4);

  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = pixels[4 * i + 3];
  }

  const count = (columns || 6) * 3;

  const totals = [];

  let best;

  for (const threshold of [
    24,
    72,
    136,
    192
  ]) {
    const mask = regions(alpha, width, threshold, count);

    totals.push(mask.parts.length);

    if (columns && mask.parts.length !== count) {
      continue;
    }

    const rows = rowsOf(mask.parts, alpha.length / width, columns);

    if (rows.length > 0 && (!best || best.parts.length < mask.parts.length)) {
      best = {
        ...mask,
        parts: rows.flat(),
        counts: rows.map(row => {
          return row.length;
        })
      };

      if (best.parts.length >= count) {
        break;
      }
    }
  }

  if (!best) {
    throw new Error(`${source} 无法分离三龄原画，按透明度检测到 ${totals.join("、")} 个轮廓`);
  }

  return {
    ...fringe(best, width, alpha),
    counts: best.counts
  };
}
