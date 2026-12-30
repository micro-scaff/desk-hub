import validatePinRect from "./validatePinRect";
import parsePinColor from "../../utils/pin/parsePinColor";
import type TPinChange from "../../types/TPinChange";
import type IPin from "./IPin";
import type IPinSet from "./IPinSet";
import pinTransform from "./pinTransform";
import resizePin from "./resizePin";
import setPinned from "./setPinned";
import layoutAfterEdit from "./layoutAfterEdit";

function restoreThumb(pin: IPin): void {
  if (!pin.thumb) {
    return;
  }

  pin.win.setBounds(pin.thumb.bounds);
  pin.scale = pin.thumb.scale;
  pin.stretch = pin.thumb.stretch;
  pin.thumb = undefined;
}

/**
 * 处理贴图内容、局部预览和单窗设置的更改，临时缩略不改变导出内容。
 * @param set 同一应用中的贴图集合。
 * @param pin 接收命令的贴图。
 * @param action 编辑或预览操作及其参数。
 * @returns 命令处理完成的信号。
 */
export default async function changePin(set: IPinSet, pin: IPin, action: TPinChange): Promise<void> {
  const {
    win, base
  } = pin;

  switch (action.kind) {
    case "card": {
      const text = pin.card?.kind === "color" ? parsePinColor(action.text) : action.text;

      if (!pin.card || pin.card.kind === "file" || !text || typeof text !== "string" || text.length > 20_000) {
        throw new Error("卡片内容无效。");
      }

      pin.card = {
        ...pin.card,
        text
      };

      return;
    }
    case "select": {
      pin.selected = !pin.selected;

      return;
    }
    case "solo": {
      if (!set.solo && !pin.selected) {
        for (const other of set.pins.values()) {
          other.selected = other === pin;
        }
      }

      set.solo = !set.solo;

      return;
    }
    case "spaces": {
      pin.spaces = !pin.spaces;
      setPinned(win, pin.pinned, pin.spaces);

      return;
    }
    case "background": {
      if (!action.value || [
        "glass",
        "pass",
        "light",
        "dark"
      ].includes(action.value)) {
        pin.background = action.value;
      }

      return;
    }
    case "resize": {
      resizePin(pin, action.width, action.height, action.lock);

      return;
    }
    case "region":
    case "thumb": {
      if (pin.thumb) {
        restoreThumb(pin);

        if (action.kind === "thumb") {
          return;
        }
      }

      const region = action.kind === "region" ? action.rect : undefined;

      if (region) {
        validatePinRect(region, pin.size);
      }

      pin.thumb = {
        bounds: win.getBounds(),
        scale: pin.scale,
        stretch: pin.stretch,
        region
      };
      resizePin(pin, region ? region.width * pin.scale : 160, region ? region.height * pin.scale : 160, true, region);

      return;
    }
    default: {
      break;
    }
  }

  if (!base || !pin.original) {
    throw new Error("此功能仅适用于图片。");
  }

  if (action.kind === "annotate" && (pin.thumb || action.revision !== pin.revision)) {
    throw new Error("贴图已变化，请在当前完整图片上重新标注。");
  }

  const undo = action.kind === "undo";

  const previous = undo ? pin.history.at(-1) : pin.original;

  if (!previous) {
    throw new Error("没有可撤销的编辑。");
  }

  const next = undo || action.kind === "original" ? await pinTransform(previous) : await pinTransform(base, action);

  if (win.isDestroyed()) {
    return;
  }

  restoreThumb(pin);

  if (undo) {
    pin.history.pop();
  } else {
    pin.history.push(base);
    let memory = 0;

    pin.history = pin.history.
        toReversed().
        filter(entry => {
          memory += entry.bytes.byteLength;

          return memory <= 96 * 1024 * 1024 || entry === base;
        }).
        slice(0, 20).
        toReversed();
  }

  pin.base = next.base;
  pin.png = next.png;
  pin.revision++;
  layoutAfterEdit(pin, next.base.size, action.kind === "left" || action.kind === "right");
}
