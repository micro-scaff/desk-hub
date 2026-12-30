/**
 * 单次截图的启动选项，延时按秒计，固定尺寸使用原图物理像素，也可重复上次区域。
 */
interface ICaptureOptions {
  delay?: number;
  repeat?: boolean;
  size?: {
    width: number;
    height: number;
  };
}

export type { ICaptureOptions as default };
