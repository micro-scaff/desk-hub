import type planImport from "./planImport";
import type IImageFile from "./images/IImageFile";

/**
 * 合并后的存档、预览统计及同一事务内待恢复的图片资源。
 */
interface IImportPlan extends ReturnType<typeof planImport> {
  images: IImageFile[];
}

export type { IImportPlan as default };
