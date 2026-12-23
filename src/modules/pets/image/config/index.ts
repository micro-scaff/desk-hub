import type IAvatarModule from "../../contracts/IAvatarModule";
import valid from "./valid";

/**
 * 本类型的存档规则，主进程和渲染进程共用，独立于图形引擎。
 */
const config: IAvatarModule["config"] = {
  version: 1,
  valid,
  defaults: () => {
    return {
      preset: "soft",
      slots: {}
    };
  }
};

export default config;
