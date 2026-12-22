import i18next, {
  changeLanguage,
  init
} from "i18next";

import resolveLanguage from "./resolveLanguage";
import i18Resources from "./resources";

/** 加载应用自带的公共与模块翻译资源，避免运行时请求网络。 */
export default async function initialize(language: string): Promise<void> {
  const lng = resolveLanguage(language);

  if (i18next.isInitialized) {
    await changeLanguage(lng);

    return;
  }

  await init({
    lng,
    resources: {
      "zh-CN": i18Resources.zh,
      "en-US": i18Resources.en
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
