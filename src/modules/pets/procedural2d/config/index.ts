import defaults from "./preset";
import valid from "./valid";

/**
 * 主进程和渲染进程共用的卡通外观版本、校验和默认参数。
 */
const config = {
  version: 1,
  valid,
  defaults
};

export default config;
