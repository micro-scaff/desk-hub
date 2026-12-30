import i18next, {
  t as translate
} from "i18next";

import i18Resources from "./resources";

/**
 * 根据当前语言获取本地文案，启动前和独立测试使用简体中文资源。
 * @param key 带有命名空间的翻译键。
 * @param values 可选的模板插值参数。
 * @returns 填入变量后的本地化文本。
 */
export default function t(key: string, values: Record<string, string | number> = {}): string {
  if (i18next.isInitialized) {
    return translate(key, values);
  }

  const [
    namespace,
    name
  ] = key.split(":");

  const resource = (i18Resources.zh as Record<string, Record<string, string>>)[namespace];

  return (resource?.[name] ?? key).replaceAll(/\{\{(\w+)\}\}/g, (match, parameter: string) => {
    return String(values[parameter] ?? match);
  });
}
