/**
 * 首页展示的触发来源，重播只在开发环境生效。
 */
type THomeContext = "startup" | "reopen" | "home" | "replay";

export type { THomeContext as default };
