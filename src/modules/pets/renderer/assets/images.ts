/** 图鉴、小游戏和静态兜底共用的宠物图片地址。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type {
  TPetKind
} from "../../types";
import catalog from "../../species/catalog";
import modelArt from "./modelArt";

const portraits = import.meta.glob<string>("../../model/*/assets/*/original/avatar.webp", {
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
  if (type === "avatar") {
    const age = catalog[kind].atlasStages[stage];

    const url = portraits[`../../model/${kind}/assets/${age}/original/avatar.webp`];

    if (url) {
      return url;
    }
  }

  return modelArt[kind][stage].src;
}
