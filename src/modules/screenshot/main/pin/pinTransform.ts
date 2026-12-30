import validateImage from "@/platform/images/validateImage";

import validatePinRect from "./validatePinRect";
import pngSize from "../output/pngSize";
import type TPinChange from "../../types/TPinChange";
import type IPinBase from "./IPinBase";

type TChange = Exclude<TPinChange, { kind: "card" | "resize" | "thumb" | "solo" | "spaces" | "select" | "background" }>;

/**
 * 分别保留无滤镜底图和应用灰度、反色后的显示图片，保留像素透明度。
 * @param current 当前底图、尺寸和滤镜状态。
 * @param action 要执行的图像编辑操作，省略时按已有状态合成。
 * @returns 更新后的底图快照与合成 PNG。
 */
export default async function pinTransform(current: IPinBase, action?: TChange): Promise<{
  base: IPinBase;
  png: Uint8Array;
}> {
  const base = {
    ...current
  };

  const {
    default: sharp
  } = await import("sharp");

  if (action?.kind === "annotate") {
    const {
      width, height
    } = pngSize(action.png);

    if (width !== base.size.width || height !== base.size.height) {
      throw new Error("标注图片尺寸与贴图不一致。");
    }

    // 画布已合成当前滤镜与标注。重新编码确认整图可解码，旧滤镜状态保留在撤销历史中。
    try {
      base.bytes = await sharp(action.png, {
        limitInputPixels: width * height
      }).png().toBuffer();
    } catch {
      throw new Error("无法读取标注图片，请重新标注。");
    }

    validateImage(base.bytes);
    base.gray = false;
    base.invert = false;
  } else if (action) {
    if (action.kind === "gray" || action.kind === "invert") {
      base[action.kind] = base[action.kind] === false;
    } else {
      const image = sharp(base.bytes);

      switch (action.kind) {
        case "left": {
          image.rotate(270);

          break;
        }
        case "right": {
          image.rotate(90);

          break;
        }
        case "horizontal": {
          image.flop();

          break;
        }
        case "vertical": {
          image.flip();

          break;
        }
        case "crop": {
          validatePinRect(action.rect, base.size);
          const {
            x: left, y: top, width, height
          } = action.rect;

          image.extract({
            left,
            top,
            width,
            height
          });

          break;
        }
        default: {
          throw new Error("不支持此编辑。");
        }
      }

      const {
        data, info
      } = await image.png().toBuffer({
        resolveWithObject: true
      });

      base.bytes = data;
      base.size = {
        width: info.width,
        height: info.height
      };
    }
  }

  if (!base.gray && !base.invert) {
    return {
      base,
      png: base.bytes
    };
  }

  const image = sharp(base.bytes);

  if (base.gray) {
    image.grayscale();
  }

  if (base.invert) {
    image.negate({
      alpha: false
    });
  }

  return {
    base,
    png: await image.png().toBuffer()
  };
}
