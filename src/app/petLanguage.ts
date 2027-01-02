/** 将宿主语言同步给当前进程中的宠物模块，独立运行时无需加载此文件。 */
import i18next from "i18next";

import petLanguage from "@/modules/pets/i18/language";

if (i18next.isInitialized) {
  petLanguage.set(i18next.language);
}

i18next.on("languageChanged", petLanguage.set);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    i18next.off("languageChanged", petLanguage.set);
  });
}
