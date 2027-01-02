/** 保存当前进程的宠物语言，未接入宿主时默认使用简体中文。 */
import zh from "./zh-CN/index.json" with { type: "json" };
import en from "./en-US/index.json" with { type: "json" };

const state: { messages: Readonly<Record<string, string>> } = {
  messages: zh
};

/**
 * 对外接收语言标识，对内只查询宠物自己的静态资源。
 */
const language = {

  /**
   * 切换中英文资源，中文地区统一使用简体中文，其他地区使用英文。
   * @param locale 宿主提供的语言标识。
   * @returns {void} 无返回值。
   */
  set(locale: string): void {
    state.messages = (/^zh(?:[-_]|$)/iu).test(locale) ? zh : en;
  },

  /**
   * 查找未插值的原始文案。
   * @param name 去掉宠物命名空间的键名。
   * @returns 当前语言的模板，未登记的键返回 undefined。
   */
  message(name: string): string | undefined {
    return Object.hasOwn(state.messages, name) ? state.messages[name] : undefined;
  }
};

export default language;
