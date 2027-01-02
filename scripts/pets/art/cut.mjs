/** 从透明原画划分连续皮肤。轮廓完全由各年龄的关节标注和原始透明度决定。 */
import sharp from "sharp";

/**
 * 把面片名称按遮挡关系排成稳定顺序。头前的手、足和耳最后切出。
 * @param plan 当前年龄的分件轮廓。
 * @returns 由远到近的部件编号。
 */
function order(plan) {
  const names = Object.keys(plan.bones);

  return [
    "body",
    ...names.toSorted((a, b) => {
      return rank(a) - rank(b);
    })
  ];

  /**
   * 判定部件处于躯干、脸部或脸前。
   * @param name 部件名。
   * @returns 画家的绘制顺序。
   */
  function rank(name) {
    if (plan.front?.includes(name)) {
      return 4;
    }

    if ((/^(?:Ear|Tongue)/u).test(name)) {
      return 3;
    }

    return name === "head" ? 2 : 1;
  }
}

/**
 * 扫描线填充分件边界。每个像素只分配给一张主纹理。
 * @param map 像素所属部件。
 * @param size 纹理边长。
 * @param points 多边形的坐标序列。
 * @param index 部件顺序编号。
 * @returns {void} 无返回值。
 */
function fill(map, size, points, index) {
  if (points.length < 6 || points.length % 2) {
    throw new Error("分件轮廓无效");
  }

  const path = points.map(value => {
    return value * size / 400;
  });

  for (let y = 0; y < size; y++) {
    const hits = [];

    for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
      const top = path[i + 1];

      const bottom = path[j + 1];

      if ((top <= y) !== (bottom <= y)) {
        hits.push(Math.round(path[i] + (path[j] - path[i]) * (y - top) / (bottom - top)));
      }
    }

    hits.sort((a, b) => {
      return a - b;
    });

    for (let k = 0; k < hits.length; k += 2) {
      map.fill(index, y * size + Math.max(0, hits[k]), y * size + Math.min(size, hits[k + 1]));
    }
  }
}

/**
 * 仅在上层遮住的位置向内延展邻近毛色，避免活动时露出透明裂缝。
 * @param plate 含原画透明通道与分件索引的画板。
 * @param index 要导出的部件。
 * @returns 带隐藏重叠区的透明分件。
 */
function separate(plate, index) {
  const {
    size, pixels, map, names, clearance
  } = plate;

  const data = Buffer.alloc(pixels.length);

  const reach = new Uint8Array(map.length);

  const queue = new Int32Array(map.length);

  const near = new Int32Array(map.length);

  const span = [
    "body",
    "head"
  ].includes(names[index]) ? 44 : 10;

  let count = 0;

  for (let i = 0; i < map.length; i++) {
    if (map[i] !== index || pixels[i * 4 + 3] === 0) {
      continue;
    }

    data.writeUInt32LE(pixels.readUInt32LE(i * 4), i * 4);

    if (pixels[i * 4 + 3] > 115 && (map[i - 1] > index || map[i + 1] > index || map[i - size] > index || map[i + size] > index)) {
      queue[count++] = i;
      near[i] = i;
      reach[i] = 1;
    }
  }

  for (let j = 0; j < count; j++) {
    const i = queue[j];

    spread(i, i - 1);
    spread(i, i + 1);
    spread(i, i - size);
    spread(i, i + size);
  }

  /**
   * 只向被遮挡的邻点扩展一次，避免相邻骨链接缝反复叠色。
   * @param i 当前像素。
   * @param n 待填的相邻像素。
   * @returns {void} 无返回值。
   */
  function spread(i, n) {
    if (n < 0 || n >= map.length || reach[n] > 0 || map[n] <= index || pixels[n * 4 + 3] <= 12) {
      return;
    }

    near[n] = near[i];
    const reflected = near[i] * 2 - n;

    const origin = map[reflected] === index && pixels[reflected * 4 + 3] > 160 ? reflected : near[i];

    data.writeUInt32LE(pixels.readUInt32LE(origin * 4), n * 4);
    const coverage = (span - reach[i]) / (span * .65);

    const taper = Math.min(1, (clearance[n] + 1) / reach[i]);

    data[n * 4 + 3] = Math.min(pixels[n * 4 + 3], 255 * Math.min(1, coverage) * taper ** 2);
    reach[n] = reach[i] + 1;

    if (reach[n] < span) {
      queue[count++] = n;
    }
  }

  return data;
}

/**
 * 建立同一坐标下的骨骼、外接框和各层透明底稿。
 * @param source 当前年龄的原始 PNG。
 * @param plan 对应的全身关键点和分件轮廓。
 * @returns 按解剖部件分离的原画及逻辑坐标转换。
 */
export default async function cut(source, plan) {
  const size = 800;

  const pixels = await sharp(source).resize(size).ensureAlpha().raw().toBuffer();

  const names = order(plan);

  const map = new Uint8Array(size * size);

  for (const [
    i,
    name
  ] of names.slice(1).entries()) {
    fill(map, size, plan.bones[name].slice(name === "head" ? 0 : 4), i + 1);
  }

  let x0 = size;

  let x1 = 0;

  let y0 = size;

  let y1 = 0;

  let area = 0;

  for (let i = 0; i < map.length; i++) {
    if (pixels[i * 4 + 3] < 24) {
      continue;
    }

    const x = i % size;

    const y = Math.floor(i / size);

    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    area++;
  }

  // 只有长耳、长尾等大幅摆动的原画需要额外留白，接地线保持一致。
  const unit = Math.min(216 / (x1 - x0), 210 / (y1 - y0)) * (plan.fit ?? 1);

  const origin = [
    128 - (x1 + x0) * unit / 2,
    231 - y1 * unit
  ];

  // 离外轮廓越近，隐藏补边越窄。只在关节内侧保留充分重叠。
  const clearance = new Uint8Array(map.length);

  for (let i = 0; i < map.length; i++) {
    if (pixels[i * 4 + 3] >= 100) {
      clearance[i] = 1 + Math.min(70, clearance[i - 1] ?? 0, clearance[i - size] ?? 0);
    }
  }

  for (let i = map.length - 1; i >= 0; i--) {
    clearance[i] = Math.min(clearance[i], 1 + Math.min(clearance[i + 1] ?? 0, clearance[i + size] ?? 0));
  }

  const plate = {
    size,
    map,
    pixels,
    names,
    unit,
    origin,
    area,
    clearance
  };

  return {
    ...plate,
    pieces: Object.fromEntries(names.map((name, i) => {
      return [
        name,
        separate(plate, i)
      ];
    }))
  };
}
