import i18next, {
  changeLanguage,
  init
} from "i18next";

import resolveLanguage from "./resolveLanguage";
import i18Resources from "./resources";

/**
 * 加载本地翻译。独立的命名空间表让资源库更新时保留原始导入值。
 * @param language 系统首选语言。
 * @returns 初始化或切换语言完成信号。
 */
export default async function initialize(language: string): Promise<void> {
  const lng = resolveLanguage(language);

  if (i18next.isInitialized) {
    await changeLanguage(lng);

    return;
  }

  await init({
    lng,
    resources: {
      "zh-CN": {
        ...i18Resources.zh
      },
      "en-US": {
        ...i18Resources.en
      }
    },
    fallbackLng: "en-US",
    supportedLngs: [
      "zh-CN",
      "en-US"
    ],
    interpolation: {
      escapeValue: false
    }
  });
}
