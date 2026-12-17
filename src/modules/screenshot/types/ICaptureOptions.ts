/** 延时按秒设置，预设尺寸使用原图物理像素。 */
interface ICaptureOptions {
  delay?: number;
  repeat?: boolean;
  size?: {
    width: number;
    height: number;
  };
}

export type { ICaptureOptions as default };
