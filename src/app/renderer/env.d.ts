import type {
  TDeskHub
} from "../preload";

declare global {

  /**
   * 为各渲染窗口声明预加载脚本注入的 DeskHub 接口。
   */
  interface Window { // eslint-disable-line @typescript-eslint/naming-convention -- 扩展浏览器已有的 Window 接口。

    /**
     * 页面通过此入口调用应用和工具公开的桌面能力。
     */
    deskHub: TDeskHub;
  }
}
