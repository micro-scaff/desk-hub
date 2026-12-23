import t from "@/i18";

import previewPoses from "../animation/previewPoses";
import type IAvatarModule from "../contracts/IAvatarModule";
import config from "./config";
import Editor from "./editor/Editor";
import Renderer from "./renderer/Cartoon";

/**
 * 提供按需加载的编辑器与渲染器，实际图形上下文由渲染器创建并报告故障。
 */
export const avatarModule: IAvatarModule = {
  config,
  availability: () => {
    return typeof CanvasRenderingContext2D === "undefined" ? {
      available: false,
      reason: t("pets:avatarArt_canvas")
    } : {
      available: true
    };
  },
  capabilities: {
    generation: "procedural",
    poses: previewPoses
  },
  Editor,
  Renderer
};
