/** 根据首选系统语言统一选择应用支持的简体中文或英文。 */
export default function resolveLanguage(language: string): "zh-CN" | "en-US" {
  return (/^zh(?:[-_]|$)/i).test(language) ? "zh-CN" : "en-US";
}
