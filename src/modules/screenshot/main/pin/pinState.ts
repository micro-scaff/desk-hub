import type IPinState from "../../types/IPinState";
import type IPin from "./IPin";
import type IPinSet from "./IPinSet";

export default function pinState(set: IPinSet, pin: IPin): IPinState {
  return {
    ...pin.size,
    revision: pin.revision,
    canUndo: pin.history.length > 0,
    selected: pin.selected,
    solo: set.solo,
    scale: pin.scale,
    opacity: pin.opacity,
    pinned: pin.pinned,
    thumb: Boolean(pin.thumb),
    stretch: pin.stretch,
    region: pin.thumb?.region,
    card: pin.card,
    background: pin.background ?? set.background
  };
}
