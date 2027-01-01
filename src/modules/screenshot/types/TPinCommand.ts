/**
 * 定义桌面贴图窗口接收的操作命令。
 */
import type TPinChange from "./TPinChange";

/**
 * 贴图右键菜单和悬浮工具栏共用的命令标识。
 */
type TPinCommand = "copy" | "save" | "toggle" | "reset" | "actual" | "zoom" | "opacity" | "close" | "paste" | "pick" | "edit" | "size" | TPinChange["kind"];

export type { TPinCommand as default };
