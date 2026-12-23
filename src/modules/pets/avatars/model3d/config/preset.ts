import type {
  TPetKind
} from "../../../types";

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

/**
 * 生成独立的三维材质与造型草稿。
 * @param kind 当前身份。
 * @returns 可序列化的第一代模型参数。
 */
export default function preset(kind: TPetKind): IModel {
  const cat = kind === "cat";

  return {
    generator: 1,
    base: cat ? "#ffb67a" : "#ffd7ae",
    ink: cat ? "#d86b2c" : "#db8f54",
    eyes: cat ? "#2c6956" : "#72442b",
    ears: cat ? "#ff9f9e" : "#b76637",
    paws: "#fff8ee",
    chest: "#fff5e5",
    nose: cat ? "#ad4844" : "#492323",
    pattern: true,
    fluffy: true,
    angle: 0
  };
}
