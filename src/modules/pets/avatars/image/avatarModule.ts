import type IAvatarModule from "../contracts/IAvatarModule";
import Editor from "./editor/Editor";
import Renderer from "./renderer/Photo";
import valid from "./config/valid";

/**
 * 单图适配和内置图片预设共用的模块入口。
 */
const avatarModule: IAvatarModule = {
  Editor,
  Renderer,
  valid,
  defaults: () => {
    return {
      preset: "soft",
      slots: {}
    };
  }
};

export default avatarModule;
