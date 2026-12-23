/**
 * 三维形象材质、花纹和观察方向的可序列化参数。
 */
interface IModel {
  generator: number;
  base: string;
  ink: string;
  eyes: string;
  ears: string;
  paws: string;
  chest: string;
  nose: string;
  fluffy: boolean;
  pattern: boolean;
  angle: number;
}

export type { IModel as default };
