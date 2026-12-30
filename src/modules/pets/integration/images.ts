import type {
  TPetKind
} from "../types";

const resources = import.meta.glob<string>("./*/{avatar,preview}.png", {
  base: "../../../../.cache/pets",
  query: "?url&no-inline",
  import: "default",
  eager: true
});

/**
 * 查找图鉴静态资源，图集之外不需要启动渲染实例。
 * @param kind 物种标识。
 * @param type 面部特写或全身形象。
 * @returns 离线图片地址。
 */
export default function images(kind: TPetKind, type: "avatar" | "preview"): string {
  return resources[`./${kind}/${type}.png`];
}
