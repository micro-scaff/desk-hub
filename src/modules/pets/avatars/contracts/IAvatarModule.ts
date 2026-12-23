import type {
  ComponentType
} from "react";

import type {
  TPetKind
} from "../../types";
import type IAvatarProps from "./IAvatarProps";

/**
 * 形象模块公开的默认配置、参数校验与视图，实例生命周期由 React 分别管理。
 */
interface IAvatarModule {
  defaults: (kind: TPetKind) => unknown;
  valid: (parameters: unknown) => boolean;
  Editor: ComponentType<{
    kind: TPetKind;
    parameters: unknown;
    onPending?: (pending:boolean)=>void;
    previewPose?: (pose:IAvatarProps["pose"])=>void;
    change: (parameters: unknown) => void;
  }>;
  Renderer: ComponentType<IAvatarProps>;
}

export type { IAvatarModule as default };
