import i18next, {
  t as translate
} from "i18next";

import i18Resources from "./resources";

/** 根据当前语言获取本地文案，启动前和独立测试使用简体中文资源。 */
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
