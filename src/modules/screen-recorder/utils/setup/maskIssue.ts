/**
 * 校验预览图与已绘制隐私遮挡的坐标依据。
 */
import type {
  IOptions
} from "../../types";

/**
 * 拒绝未加载的缩略图及不同来源或尺寸的遮挡混用。
 * @param options 当前录制来源和已有遮挡。
 * @param preview 当前已载入的完整缩略图尺寸，未加载时为空。
 * @returns 无法框选的原因对应的文案键，允许框选时返回空值。
 */
export default function maskIssue(options: IOptions, preview?: IOptions["maskSource"]): string | undefined {
  if (!preview || !preview.id || preview.id !== options.sourceId || !(preview.width > 0 && preview.height > 0)) {
    return "maskPreviewUnavailable";
  }

  const saved = options.maskSource;

  if (options.masks.length > 0 && (saved?.id !== preview.id || saved.width !== preview.width || saved.height !== preview.height)) {
    return "maskPreviewChanged";
  }
}
