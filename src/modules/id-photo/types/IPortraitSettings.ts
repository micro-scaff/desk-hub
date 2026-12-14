interface IPortraitSettings {
  size: string;
  width: number;
  height: number;
  cutout: boolean;
  scale: number;
  x: number;
  y: number;
  format: "jpg" | "png" | "pdf";
  color: string;
}

export type { IPortraitSettings as default };
