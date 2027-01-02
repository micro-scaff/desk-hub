/** 宠物外观与当前家庭存档共用版本号，颜色由物种自身的预设提供。 */
import valid from "../renderer/avatar/config/valid";
import rules from "../config/rules.json" with { type: "json" };
import defaults from "./preset";

/**
 * 主进程、庭院与渲染器共用的存档版本、校验和宠物默认外观。
 */
const config = {
  version: rules.version,
  valid,
  defaults
};

export default config;
