import type TPinChange from "./TPinChange";

/** 贴图右键菜单、快捷键和悬浮工具条使用同一组动作。 */
type TPinCommand = "copy" | "save" | "toggle" | "reset" | "actual" | "zoom" | "opacity" | "close" | "paste" | "pick" | "edit" | "size" | TPinChange["kind"];

export type { TPinCommand as default };
