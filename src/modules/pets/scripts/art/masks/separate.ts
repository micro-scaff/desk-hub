/** 按分件索引提取透明纹理，补齐关节活动时被遮挡的边缘。 */
import type IPlate from "../types/IPlate";

/**
 * 仅在上层遮住的位置向内延展邻近毛色，避免活动时露出透明裂缝。
 * @param plate 含原画透明通道与分件索引的画板。
 * @param index 要导出的部件。
 * @returns 带隐藏重叠区的透明分件。
 */
export default function separate(plate: Omit<IPlate, "pieces">, index: number): Buffer {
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
  function spread(i: number, n: number): void {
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
