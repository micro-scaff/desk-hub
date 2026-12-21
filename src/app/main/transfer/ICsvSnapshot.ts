import type {
  TOfficeMode
} from "@/modules/office/types";
import type {
  ISettings
} from "@/settings/schema";

import type ISnapshot from "./ISnapshot";

type TOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/** 旧版 CSV 未提供的设置在合并时从本机补齐。 */
interface ICsvSnapshot extends Omit<ISnapshot, "settings"> {
  settings: TOptional<Omit<ISettings, "appearance" | "enabled">, "favorites" | "refreshShortcut"> & {
    appearance: TOptional<ISettings["appearance"], "sidebarMode">;
    enabled: TOptional<ISettings["enabled"], TOfficeMode>;
  };
}

export type { ICsvSnapshot as default };
