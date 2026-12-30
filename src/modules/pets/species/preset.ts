import type ICoat from "@/shared/avatar/types/ICoat";

import catalog from "./catalog";

/**
 * 取宠物预设的独立副本，避免外观编辑修改共享定义。
 * @param kind 存档中的宠物 ID。
 * @param index 预设序号，省略时读取宠物指定的默认款式。
 * @returns 与原存档字段兼容的外观数据。
 */
export default function preset(kind: keyof typeof catalog, index: number = catalog[kind].defaultPalette): ICoat {
  const {
    palette
  } = catalog[kind];

  return {
    ...(palette[index] ?? palette[0])
  };
}
