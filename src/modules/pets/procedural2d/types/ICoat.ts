/**
 * 卡通形象的种子、毛色和斑纹参数。
 */
interface ICoat {
  generator: number;
  seed: number;
  base: string;
  ink: string;
  eyes: string;
  nose: string;
  chest: string;
  belly: string;
  paws: string;
  tip: string;
  pattern: string;
  fluffy: boolean;
  intensity: number;
}

export type { ICoat as default };
