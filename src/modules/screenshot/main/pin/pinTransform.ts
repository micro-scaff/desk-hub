import validatePinRect from "./validatePinRect";
import type TPinChange from "../../types/TPinChange";
import type IPinBase from "./IPinBase";

type TChange = Exclude<TPinChange, { kind: "card" | "resize" | "thumb" | "solo" | "spaces" | "select" | "group" | "background" }>;

/** 保存无滤镜底图；切换滤镜只合成输出，灰度和反色均保留 alpha。 */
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

  if (action) {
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
