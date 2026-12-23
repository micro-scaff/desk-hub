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
    base: cat ? "#ffc181" : "#e7af77",
    ink: cat ? "#cd783f" : "#bf7c4c",
    eyes: "#422e32",
    ears: cat ? "#ff9f9e" : "#a56646",
    paws: "#fff8ee",
    chest: "#fff3dc",
    nose: cat ? "#953734" : "#542c27",
    pattern: true,
    fluffy: true,
    angle: 0
  };
}
