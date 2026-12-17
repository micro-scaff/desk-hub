import type {
  ISettings
} from "@/settings/schema";

import type ISnapshot from "./ISnapshot";

/** 旧版 CSV 没有收藏字段，合并时才从本机设置补齐。 */
interface ICsvSnapshot extends Omit<ISnapshot, "settings"> {
  settings: Omit<ISettings, "favorites"> & Partial<Pick<ISettings, "favorites">>;
}

export type { ICsvSnapshot as default };
