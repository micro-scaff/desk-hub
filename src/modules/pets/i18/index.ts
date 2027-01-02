/** 供宠物界面、主进程和独立逻辑查询本地文案。 */
import language from "./language";

/**
 * 读取宠物文案并原样插入名字、数值等参数，不依赖宿主的翻译初始化。
 * @param key 带 pets 命名空间的翻译键。
 * @param values 模板参数，未提供的占位符原样保留。
 * @returns 完成插值的文本，未登记的键原样返回。
 */
export default function t(key: string, values: Record<string, string | number> = {}): string {
  const prefix = "pets:";

  const message = key.startsWith(prefix) ? language.message(key.slice(prefix.length)) : undefined;

  return message?.replaceAll(/\{\{(\w+)\}\}/gu, (match, name: string) => {
    return String(values[name] ?? match);
  }) ?? key;
}
