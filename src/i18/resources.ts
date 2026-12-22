import common from "./locales/zh-CN/common.json" with { type: "json" };
import tools from "./locales/zh-CN/tools.json" with { type: "json" };

/** 由应用层注入模块资源，公共层只维护公共默认文案。 */
const resources: { zh: Record<string, Record<string, string>>;
en: Record<string, Record<string, string>>; } = {
  zh: {
    common,
    tools
  },
  en: {}
};

export default resources;
