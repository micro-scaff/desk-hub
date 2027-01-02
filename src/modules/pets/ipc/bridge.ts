/** 由宿主在挂载庭院或桌面前注入本窗口的受限接口。 */
import type TPetBridge from "../types/ipc/TPetBridge";

const host: { pets?: TPetBridge } = {};

/** 只接收宠物桥接对象，不读取宿主窗口的其他能力。 */
const bridge = {

  /**
   * 绑定当前渲染进程的预加载接口。
   * @param pets 宿主暴露的宠物接口，卸载后传入 undefined 解除绑定。
   * @returns {void} 无返回值。
   */
  connect(pets: TPetBridge | undefined): void {
    host.pets = pets;
  },

  /**
   * 获取当前窗口的宠物接口，缺少绑定时提示宿主完成初始化。
   * @returns 庭院和桌面可用的受限操作。
   */
  get pets(): TPetBridge {
    if (!host.pets) {
      throw new Error("请在挂载宠物页面前调用 bridge.connect() 绑定宠物接口。");
    }

    return host.pets;
  }
};

export default bridge;
