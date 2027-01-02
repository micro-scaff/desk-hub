/**
 * 描述已校验的迁移文件，允许只携带部分工作表。
 */
import type ISnapshot from "./ISnapshot";
import type ITransferImage from "./ITransferImage";

/**
 * 已提供的工作表采用完整的当前结构，未提供的类别保留本机数据。
 */
interface IImportSnapshot extends Partial<ISnapshot> {
  images?: ITransferImage[];
}

export type { IImportSnapshot as default };
