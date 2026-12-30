import i18next from "i18next";

type TMessages = Record<string, Record<string, string>>;

/**
 * 在开发时替换变动的命名空间，删除过期键并通知已挂载的页面。
 * @param language 当前更新的资源语言。
 * @param previous 上一次导入的资源。
 * @param next 更新后的完整资源。
 * @returns {void} 无返回值。
 */
export default function updateResources(language: string, previous: TMessages, next: TMessages): void {
  if (!i18next.isInitialized) {
    return;
  }

  for (const [
    name,
    messages
  ] of Object.entries(previous)) {
    if (messages !== next[name]) {
      i18next.removeResourceBundle(language, name);
    }
  }

  for (const [
    name,
    messages
  ] of Object.entries(next)) {
    if (previous[name] !== messages) {
      i18next.addResourceBundle(language, name, messages);
    }
  }
}
