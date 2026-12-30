import type IPinPanel from "../../types/IPinPanel";
import type IPinSet from "./IPinSet";
import pinBounds from "./pinBounds";

/**
 * 为主窗口汇总贴图分组、选择状态和本机存档。
 * @param set 当前贴图集合。
 * @param archives 从本机读取的存档摘要列表。
 * @returns 不含原始图片字节的管理面板快照。
 */
export default function pinPanel(set: IPinSet, archives: IPinPanel["archives"]): IPinPanel {
  const {
    groups, solo, background
  } = set;

  const pins = [
    ...set.pins.entries()
  ].
      filter(([
        , pin
      ]) => {
        return !pin.loading;
      }).
      map(([
        id,
        pin
      ]) => {
        const {
          group, selected, hidden, pinned, opacity
        } = pin;

        const {
          width, height
        } = pinBounds(pin);

        return {
          id,
          label: pin.card?.text.slice(0, 40) ?? `图片 ${id} · ${pin.size.width} × ${pin.size.height}`,
          group,
          selected,
          hidden,
          pinned,
          width,
          height,
          opacity
        };
      });

  return {
    groups,
    solo,
    background,
    pins,
    archives
  };
}
