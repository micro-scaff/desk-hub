/** 为当前物种读取一份可独立调整的配色。 */
import type ICoat from "../renderer/avatar/types/ICoat";
import catalog from "./catalog";

/**
 * 取宠物预设的独立副本，避免外观编辑修改共享定义。
 * @param kind 存档中的宠物 ID。
 * @param index 预设序号，省略时读取宠物指定的默认款式。
 * @returns 当前版本可编辑的外观数据。
 */
export default function preset(kind: keyof typeof catalog, index: number = catalog[kind].defaultPalette): ICoat {
  const {
    palette
  } = catalog[kind];

  return {
    ...(palette[index] ?? palette[0])
  };
}
