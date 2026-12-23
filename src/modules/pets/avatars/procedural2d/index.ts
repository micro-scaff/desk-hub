import type IAvatarModule from "../contracts/IAvatarModule";
import defaults from "./config/preset";
import valid from "./config/valid";
import Editor from "./editor/Editor";
import Renderer from "./renderer/Cartoon";

/**
 * 向集成宿主公开默认值、校验、编辑与渲染能力。
 */
export const avatarModule: IAvatarModule = {
  defaults,
  valid,
  Editor,
  Renderer
};
