import type {
  TDeskHub
} from "../preload";

declare global {
  // eslint-disable-next-line @typescript-eslint/naming-convention -- 扩展浏览器已有的 Window 接口。
  interface Window {
    deskHub: TDeskHub;
  }
}
