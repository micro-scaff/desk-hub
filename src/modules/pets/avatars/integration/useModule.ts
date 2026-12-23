import {
  useEffect,
  useState
} from "react";

import type IAvatarModule from "../contracts/IAvatarModule";
import type IAvatarSelection from "../contracts/IAvatarSelection";

const loaders = {
  image: () => {
    return import("../image");
  },
  procedural2d: () => {
    return import("../procedural2d");
  },
  model3d: () => {
    return import("../model3d");
  }
};

type TId = IAvatarSelection["active"];

/**
 * 只加载选中的模块，忽略切换或卸载后才完成的旧请求。
 * @param type 当前形象类型。
 * @returns 已载入的模块，等待中为空，失败时为 null。
 */
export default function useModule(type: TId): IAvatarModule | null | undefined {
  const [
    result,
    setResult
  ] = useState<{type: TId;
api: IAvatarModule | null;}>();

  useEffect(() => {
    let active = true;

    const load = async (): Promise<void> => {
      let api: IAvatarModule | null = null;

      try {
        if (typeof type === "string" && Object.hasOwn(loaders, type)) {
          const loaded = await loaders[type]();

          api = loaded.avatarModule;
        }
      } catch (error) {
        console.warn(error);
      }

      if (active) {
        setResult({
          type,
          api
        });
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [
    type
  ]);

  return result?.type === type ? result.api : undefined;
}
