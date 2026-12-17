import type TPinManage from "../../types/TPinManage";
import type IPinSet from "./IPinSet";

/** 管理入口只对集合中仍存在的窗口生效。空分组名专指未分组。 */
export default function managePins(set: IPinSet, action: TPinManage): void {
  const list = [
    ...set.pins.values()
  ].filter(p => {
    return !p.loading;
  });

  const group = "group" in action ? action.group : undefined;

  const selected = list.filter(pin => {
    return group === undefined ? pin.selected : pin.group === group;
  });

  const {
    groups
  } = set;

  const index = group ? groups.indexOf(group) : -1;

  if ([
    "rename",
    "sort",
    "dissolve"
  ].includes(action.kind) && index < 0) {
    throw new Error("贴图组不存在。");
  }

  switch (action.kind) {
    case "create":
    case "rename": {
      const name = (action.kind === "rename" ? action.name : action.group).trim();

      if (!name || name.length > 40 || groups.includes(name) || (groups.length >= 256 && action.kind === "create")) {
        throw new Error("请填写不重复的组名，最多 40 字。");
      }

      if (action.kind === "create") {
        groups.push(name);

        for (const pin of list) {
          if (pin.selected) {
            pin.group = name;
          }
        }
      } else {
        groups[index] = name;

        for (const pin of selected) {
          pin.group = name;
        }
      }

      break;
    }
    case "sort": {
      const target = index + Math.sign(action.step);

      if (target >= 0 && target < groups.length) {
        const old = groups[index];

        groups[index] = groups[target];
        groups[target] = old;
      }

      break;
    }
    case "assign": {
      if (action.group !== "" && !groups.includes(action.group)) {
        throw new Error("贴图组不存在。");
      }

      for (const pin of list) {
        if (pin.selected) {
          pin.group = action.group;
        }
      }

      break;
    }
    case "dissolve": {
      groups.splice(index, 1);

      for (const pin of selected) {
        pin.group = "";
      }

      break;
    }
    case "toggle":
    case "focus": {
      const pin = set.pins.get(action.id);

      if (pin) {
        if (action.kind === "toggle") {
          pin.selected = !pin.selected;
        } else {
          pin.hidden = false;
          set.solo = false;
          pin.win.show();
          pin.win.focus();
        }
      }

      break;
    }
    case "all":
    case "none": {
      for (const pin of list) {
        pin.selected = action.kind === "all";
      }

      break;
    }
    case "solo": {
      set.solo = !set.solo && selected.length > 0;

      break;
    }
    case "showAll": {
      set.solo = false;

      for (const pin of list) {
        pin.hidden = false;
      }

      break;
    }
    case "visible": {
      set.solo = false;

      for (const pin of selected) {
        pin.hidden = !action.visible;
      }

      break;
    }
    case "move": {
      if (
        [
          action.x,
          action.y
        ].every(v => {
          return Number.isSafeInteger(v) && Math.abs(v) < 1_000_000;
        })
      ) {
        for (const pin of selected) {
          const {
            x, y
          } = pin.win.getBounds();

          pin.win.setPosition(x + action.x, y + action.y);
        }
      }

      break;
    }
    case "opacity": {
      if (action.value >= 0.2 && action.value <= 1 && Number.isFinite(action.value)) {
        for (const pin of selected) {
          pin.opacity = action.value;
          pin.win.setOpacity(pin.opacity);
        }
      }

      break;
    }
    case "background": {
      if ([
        "glass",
        "pass",
        "light",
        "dark"
      ].includes(action.value)) {
        set.background = action.value;
      }

      break;
    }
    case "close": {
      for (const pin of selected) {
        pin.win.close();
      }

      break;
    }
    default: {
      throw new Error("未知的管理操作。");
    }
  }
}
