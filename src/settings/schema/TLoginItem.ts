/**
 * 登录项属于当前系统用户，独立于可迁移的应用设置。
 */
type TLoginItem = "enabled" | "disabled" | "approval" | "blocked" | "development" | "unsupported";

export type { TLoginItem as default };
