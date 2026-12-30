import type TPinChange from "./TPinChange";

/**
 * 贴图右键菜单、快捷键和悬浮工具栏共用的命令标识。
 */
type TPinCommand = "copy" | "save" | "toggle" | "reset" | "actual" | "zoom" | "opacity" | "close" | "paste" | "pick" | "edit" | "size" | TPinChange["kind"];

export type { TPinCommand as default };
