import type IAvatarModule from "../contracts/IAvatarModule";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import image from "../image/config";
import model3d from "../model3d/config";
import procedural2d from "../procedural2d/config";

type TId = IAvatarSelection["active"];

const configs: Record<TId, IAvatarModule["config"]> = {
  procedural2d,
  image,
  model3d
};

// 仅在界面加载和编辑这些形象，首项也是旧档的默认显示类型。
const visibleIds: readonly [TId, ...TId[]] = [
  "procedural2d"
];

/**
 * 主进程与渲染进程共用的形象配置和编辑入口，不加载图形引擎。
 */
const registry = {
  configs,
  ids: Object.keys(configs) as TId[],
  visibleIds,
  defaultId: visibleIds[0],

  /**
   * 为庭院、桌面和编辑器统一选择可见形象。
   * @param id 存档或草稿中的形象类型。
   * @returns 当前可显示的类型。
   */
  visibleId: (id?: TId): TId => {
    return id && visibleIds.includes(id) ? id : visibleIds[0];
  },
  has: (id: unknown): id is TId => {
    return typeof id === "string" && Object.hasOwn(configs, id);
  }
};

export default registry;
