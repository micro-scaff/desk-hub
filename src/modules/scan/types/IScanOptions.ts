import type TCorners from "./TCorners";

interface IScanOptions {
  corners: TCorners | null;
  perspective: boolean;
  mode: "color" | "original" | "gray" | "mono";
  shadow: number;
  white: number;
  clarity: number;
  auto: boolean;
  angle: number;
  turns: number;
}

export type { IScanOptions as default };
