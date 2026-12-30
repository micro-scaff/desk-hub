import type {
  ISettings
} from "@/settings/schema";

import type ISnapshot from "./ISnapshot";
import type ITransferImage from "./ITransferImage";

type TOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/**
 * 迁移文件可省略工作表或可选设置，合并时保留对应的本机数据。
 */
interface IImportSnapshot extends Partial<Omit<ISnapshot, "settings">> {
  images?: ITransferImage[];
  settings?: TOptional<Omit<ISettings, "appearance" | "enabled">, "favorites" | "refreshShortcut"> & {
    appearance: TOptional<ISettings["appearance"], "sidebarMode">;
    enabled: TOptional<ISettings["enabled"], "word-pdf" | "word-images" | "ppt-images" | "pdf-images">;
  };
}

export type { IImportSnapshot as default };
