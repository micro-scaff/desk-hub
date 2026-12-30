import zh from "./zhResources";
import en from "./enResources";
import updateResources from "./updateResources";

/**
 * 统一提供中英文资源。所有窗口和独立测试通过相同的入口获取文案。
 */
const resources = {
  zh,
  en
};

if (import.meta.hot) {

  // 两种语言的文件可能先后保存，Vite 只传回本次变更的模块。
  import.meta.hot.accept([
    "./zhResources",
    "./enResources"
  ], ([
    chinese,
    english
  ]) => {
    if (chinese) {
      const next = chinese.default as typeof zh;

      updateResources("zh-CN", resources.zh, next);
      resources.zh = next;
    }

    if (english) {
      const next = english.default as typeof en;

      updateResources("en-US", resources.en, next);
      resources.en = next;
    }
  });
}

export default resources;
