import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

type TKind = IAvatarProps["kind"];

interface IAssets {
  atlas: unknown;
  texture: HTMLImageElement;
}

interface IEntry {
  users: number;
  promise: Promise<IAssets>;
  controller: AbortController;
}

interface IHandle {
  promise: Promise<IAssets>;
  release: () => void;
}

const resources = import.meta.glob<string>("./*/{atlas.json,texture.png}", {
  base: "../../../../../.cache/pets",
  query: "?url&no-inline",
  import: "default",
  eager: true
});

const cache = new Map<TKind, IEntry>();

// 一张解码图集占 16 MiB。桌面恢复时分批解码，避免系统同时丢弃多个待上传的图像。
const slots = {
  free: 3,
  queue: [] as (() => void)[]
};

async function metadata(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    signal
  });

  if (!response.ok) {
    throw new Error("宠物图集信息加载失败");
  }

  return response.json();
}

async function decode(url: string, signal: AbortSignal): Promise<HTMLImageElement> {
  if (slots.free) {
    slots.free--;
  } else {
    await new Promise<void>(resolve => {
      slots.queue.push(resolve);
    });
  }

  const texture = new Image();

  const cancel = (): void => {
    texture.removeAttribute("src");
  };

  signal.addEventListener("abort", cancel, {
    once: true
  });

  try {
    signal.throwIfAborted();
    texture.src = url;
    await texture.decode();

    if (texture.naturalWidth !== 2048 || texture.naturalHeight !== 2048) {
      throw new Error("宠物图集尺寸错误");
    }

    return texture;
  } finally {
    signal.removeEventListener("abort", cancel);
    const next = slots.queue.shift();

    if (next) {
      next();
    } else {
      slots.free++;
    }
  }
}

async function load(kind: TKind, signal: AbortSignal): Promise<IAssets> {
  const dir = `./${kind}/`;

  const json = resources[`${dir}atlas.json`];

  const image = resources[`${dir}texture.png`];

  if (!json || !image) {
    throw new Error("缺少宠物图集");
  }

  const [
    atlas,
    texture
  ] = await Promise.all([
    metadata(json, signal),
    decode(image, signal)
  ]);

  return {
    atlas,
    texture
  };
}

/**
 * 同物种视图共享图集请求与解码结果，最后一个视图离开时取消未完成的加载。
 * @param kind 物种标识。
 * @returns 离线资源加载结果和当前视图的释放方法。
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
