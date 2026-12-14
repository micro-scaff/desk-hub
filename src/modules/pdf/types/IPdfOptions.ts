import type {
  IWatermark
} from "@/shared/utils/watermark";

/** 只有当前工具可见的选项才参与处理，隐藏页保留各自的设置。 */
interface IPdfOptions {
  range: string;
  individual: boolean;
  a4: boolean;
  mark?: IWatermark;
  scan: boolean;
}

export type { IPdfOptions as default };
