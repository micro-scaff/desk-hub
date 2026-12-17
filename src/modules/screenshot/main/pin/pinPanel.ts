import type IPinPanel from "../../types/IPinPanel";
import type IPinSet from "./IPinSet";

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
          group, selected, hidden, pinned, opacity, win
        } = pin;

        const {
          width, height
        } = win.getBounds();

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
