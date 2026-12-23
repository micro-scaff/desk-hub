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

/**
 * 两个进程共用的形象目录，注册顺序即庭院展示顺序，不加载图形引擎。
 */
const registry = {
  configs,
  ids: Object.keys(configs) as TId[],
  defaultId: "procedural2d" as TId,
  has: (id: unknown): id is TId => {
    return typeof id === "string" && Object.hasOwn(configs, id);
  }
};

export default registry;
