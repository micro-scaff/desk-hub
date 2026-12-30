import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import readBundle from "./readBundle";

type TKind = IAvatarProps["kind"];

const resources = import.meta.glob<string>("../../assets/live2d/*/*.{moc3,png}", {
  query: "?url",
  import: "default",
  eager: true
});

const metadata = import.meta.glob("../../assets/live2d/*/*.json", {
  import: "default",
  eager: true
});

async function load(kind: TKind, signal: AbortSignal): Promise<ReturnType<typeof readBundle> & { texture: HTMLImageElement }> {
  const dir = `../../assets/live2d/${kind}/`;

  const json = Object.fromEntries(Object.entries(metadata).
      filter(([
        path
      ]) => {
        return path.startsWith(dir);
      }).
      map(([
        path,
        data
      ]) => {
        return [
          path.slice(dir.length),
          data
        ];
      }));

  const texture = new Image();

  texture.src = resources[`${dir}texture.png`];
  const [
    response
  ] = await Promise.all([
    fetch(resources[`${dir + kind}.moc3`], {
      signal
    }),
    texture.decode()
  ]);

  if (!response.ok || !texture.naturalWidth) {
    throw new Error("宠物模型加载失败");
  }

  const bytes = new Uint8Array(await response.arrayBuffer());

  return {
    ...readBundle(kind, json, bytes),
    texture
  };
}

interface IEntry {
  users: number;
  promise: ReturnType<typeof load>;
  controller: AbortController;
}

interface IHandle {
  promise: ReturnType<typeof load>;
  release: () => void;
}

const cache = new Map<TKind, IEntry>();

/**
 * 按物种复用原始模型数据与已解码纹理，最后一个显示实例离开时释放引用并取消加载。
 * @param kind 猫或狗。
 * @returns 资源加载结果与当前引用的归还方法。
 */
export default function acquire(kind: TKind): IHandle {
  let entry = cache.get(kind);

  if (!entry) {
    const controller = new AbortController();

    entry = {
      users: 0,
      controller,
      promise: load(kind, controller.signal)
    };
    cache.set(kind, entry);
  }

  const current = entry;

  current.users++;
  let active = true;

  return {
    promise: current.promise,
    release: () => {
      if (active && --current.users === 0) {
        cache.delete(kind);
        current.controller.abort();
      }

      active = false;
    }
  };
}
