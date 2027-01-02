/** 图鉴、小游戏和静态兜底共用的宠物图片地址。 */
import type IAvatarProps from "../contracts/IAvatarProps";
import type {
  TPetKind
} from "../types";
import modelArt from "./modelArt";

const resources = import.meta.glob<string>([
  "./*/{avatar,preview}.png",
  "!./cat/*"
], {
  base: "../../../../.cache/pets",
  query: "?url&no-inline",
  import: "default",
  eager: true
});

/**
 * 查找图鉴静态资源，图集之外不需要启动渲染实例。
 * @param kind 物种标识。
 * @param type 面部特写或全身形象。
 * @param stage 成长阶段，未指定时使用幼年形象。
 * @returns 离线图片地址。
 */
export default function images(kind: TPetKind, type: "avatar" | "preview", stage: IAvatarProps["stage"] = 0): string {
  return modelArt[kind]?.[stage].src ?? resources[`./${kind}/${type}.png`];
}
