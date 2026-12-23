import type {
  ComponentType
} from "react";

import type {
  TPetKind
} from "../types";
import type IAvatarAvailability from "./IAvatarAvailability";
import type IAvatarCapabilities from "./IAvatarCapabilities";
import type IAvatarProps from "./IAvatarProps";

/**
 * 形象模块按需加载的能力与视图，实例生命周期由 React 分别管理。
 */
interface IAvatarModule {
  config: {
    version: number;
    defaults: (kind: TPetKind) => unknown;
    valid: (parameters: unknown) => boolean;
    migrate?: (version: number, parameters: unknown) => unknown;
  };
  availability: () => IAvatarAvailability;
  capabilities: IAvatarCapabilities;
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
