import type {
  TCareAction,
  TPetKind
} from "../types";

/**
 * 形象渲染输入。外层负责尺寸与路线，角色在正方形内以底部中心为锚点。
 */
interface IAvatarProps {
  kind: TPetKind;
  stage: 0 | 1 | 2;
  pose: "idle" | "run" | "pet" | "stretch" | TCareAction;
  petting?: boolean;
  facing?: "left" | "right";

  /** 漫游时每个完整步态周期的毫秒数，以及随路线暂停、恢复的相位。 */
  gait?: {
    period: number;
    phase: () => number;
  };
  paused?: boolean;
  parameters?: unknown;
  onError?: (message: string) => void;
  onReady?: () => void;
  reduced?: boolean;
  preview?: boolean;
  scene: "desktop" | "garden";
}

export type { IAvatarProps as default };
