/** 手绘图集里的分龄骨架元数据。位置均已转为 256 画布的逻辑坐标。 */
interface ISkin {
  scale: number;
  body: number[];
  head: number[];
  eyes: number[][];
  mouth: number[];
  bones: Record<string, number[]>;
}

export type { ISkin as default };
