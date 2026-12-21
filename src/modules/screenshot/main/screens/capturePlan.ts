import type {
  Display,
  Rectangle
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

import type IScreenImage from "@/platform/screens/IScreenImage";

import type ICaptureOptions from "../../types/ICaptureOptions";
import type IScrollRegion from "../IScrollRegion";

/** 取屏缩略图可能比申报尺寸差 1 px，选区校验以送至画布的位图为准。 */
function imageSize(image: IScreenImage): Electron.Size {
  const {
    bytes, mime
  } = image;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return mime === "image/bmp" ? {
    width: view.getInt32(18, true),
    height: Math.abs(view.getInt32(22, true))
  } : {
    width: view.getUint32(16),
    height: view.getUint32(20)
  };
}

function fits(box: Rectangle, size: Electron.Size): boolean {
  return [
    box.x,
    box.y,
    box.width,
    box.height
  ].every(value => {
    return Number.isSafeInteger(value);
  }) &&
    box.x >= 0 && box.y >= 0 && box.width > 0 && box.height > 0 &&
    box.x + box.width <= size.width && box.y + box.height <= size.height;
}

interface IPlan {
  begin: (options: ICaptureOptions, current?: Display) => void;
  countdown: (controller: AbortController, tick: (value: number) => void, seconds: number) => Promise<void>;
  cancelDelay: () => void;
  prepare: (images: IScreenImage[]) => IScreenImage[];
  displayId?: number;
  initial: (id: number) => Rectangle | undefined;
  remember: (image: IScreenImage, box: Rectangle) => void;
  confirm: () => void;
  reset: () => void;
}

/** 仅记忆本次运行最后确认的选区坐标，不保存画面。取消、保存失败不会覆盖记录。 */
export default function capturePlan(): IPlan {
  let last: IScrollRegion | undefined;

  let pending: IScrollRegion | undefined;

  let target: IScrollRegion | undefined;

  let preset: Electron.Size | undefined;

  let displayId: number | undefined;

  let waiting: AbortController | undefined;

  function begin(options: ICaptureOptions, current?: Display): void {
    target = undefined;
    pending = undefined;
    preset = undefined;
    displayId = undefined;

    if (options.repeat) {
      if (!last) {
        throw new Error("没有可重复的选区，或显示器已变化。请先手动截图。");
      }

      target = last;
      ({
        displayId
      } = last);
    } else if (options.size !== undefined && current) {
      const {
        width, height
      } = options.size;

      if ([
        width,
        height
      ].some(value => {
        return !(Number.isSafeInteger(value) && value > 0);
      })) {
        throw new Error("请使用正整数设置截图宽高。");
      }

      displayId = current.id;
      preset = {
        width,
        height
      };
    }
  }

  async function countdown(controller: AbortController, tick: (value: number) => void, seconds = 0): Promise<void> {
    if (!Number.isSafeInteger(seconds) || seconds < 0 || seconds > 60) {
      throw new Error("延时需要是 0 到 60 秒的整数。");
    }

    waiting = controller;

    try {
      for (let left = seconds; left > 0; left--) {
        tick(left);
        // eslint-disable-next-line no-await-in-loop -- 每秒更新一次倒计时，取消时立即中断。
        await wait(1000, undefined, {
          signal: controller.signal
        });
      }
    } finally {
      waiting = undefined;
      tick(0);
    }
  }

  function prepare(images: IScreenImage[]): IScreenImage[] {
    if (displayId === undefined) {
      return images;
    }

    const image = images.find(item => {
      return item.display.id === displayId;
    });

    if (!image) {
      throw new Error("找不到目标显示器，请重新选择截屏区域。");
    }

    const size = imageSize(image);

    if (preset) {
      target = {
        displayId,
        box: {
          x: Math.floor((size.width - preset.width) / 2),
          y: Math.floor((size.height - preset.height) / 2),
          ...preset
        }
      };
    }

    if (!target || !fits(target.box, size)) {
      throw new Error(`选区超出当前屏幕，可用范围为 ${size.width} × ${size.height} px。`);
    }

    return images;
  }

  return {
    begin,
    countdown,
    cancelDelay: () => {
      waiting?.abort();
    },
    prepare,
    get displayId() {
      return displayId;
    },
    initial: (id: number) => {
      return (target?.displayId === id ? target.box : undefined);
    },
    remember: (image: IScreenImage, box: Rectangle) => {
      if (box && fits(box, imageSize(image))) {
        pending = {
          displayId: image.display.id,
          box
        };
      }
    },
    confirm: () => {
      if (pending) {
        last = pending;
      }
    },
    reset: () => {
      pending = undefined;
      last = undefined;
    }
  };
}
