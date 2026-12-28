/**
 * 从配置对象复制明确支持的字段，保留缺省值及原有类型供后续校验。
 * @param value 原配置。
 * @param keys 当前界面或业务规则支持的字段名。
 * @returns 仅包含白名单字段的独立对象。
 */
export default function pickFields<T>(value: T, keys: readonly string[]): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  return Object.fromEntries(keys.filter(key => {
    return Object.hasOwn(value, key);
  }).map(key => {
    return [
      key,
      Reflect.get(value, key)
    ];
  })) as T;
}
