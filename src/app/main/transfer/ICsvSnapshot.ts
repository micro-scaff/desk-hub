import type {
  ISettings
} from "@/settings/schema";

import type ISnapshot from "./ISnapshot";

type TOptional = "favorites" | "refreshShortcut";

/** 旧版 CSV 没有收藏或截图刷新快捷键字段，合并时才从本机设置补齐。 */
interface ICsvSnapshot extends Omit<ISnapshot, "settings"> {
  settings: Omit<ISettings, TOptional> & Partial<Pick<ISettings, TOptional>>;
}

export type { ICsvSnapshot as default };
