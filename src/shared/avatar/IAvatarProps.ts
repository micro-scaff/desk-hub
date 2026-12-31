/**
 * 形象渲染输入。外层负责尺寸与路线，角色在正方形内以底部中心为锚点。
 * @typeParam K 宿主指定的形象标识类型。
 */
interface IAvatarProps<K extends string = string> {
  kind: K;
  stage: 0 | 1 | 2;
  pose: "idle" | "run" | "pet" | "stretch" | "feed" | "play" | "rest";
  petting?: boolean;
  facing?: "left" | "right";

  /**
   * 漫游时每个完整步态周期的毫秒数，以及随路线暂停、恢复的相位。
   */
  gait?: {
    period: number;

    /**
     * 出发时的周期（毫秒）。依速度选步幅的角色在同一路段内保持该步幅。
     */
    initialPeriod?: number;

    /**
     * 读取当前路线的步态相位，暂停期间保留进度。
     * @returns 以弧度表示的步态相位。
     */
    phase: () => number;

    /**
     * 按实际路线将足端前后距离投影到角色的横轴。
     * @param step 在 256 单位画幅内沿路线前进的距离，向后为负。
     * @returns 同一画幅下相对当前位置的水平偏移，按角色朝向为正。
     */
    project?: (step: number) => number;
  };
  paused?: boolean;
  parameters?: unknown;

  /**
   * 向宿主报告形象资源加载或绘制失败。
   * @param message 失败原因。
   * @returns {void} 无返回值。
   */
  onError?: (message: string) => void;

  /**
   * 通知宿主宠物形象已准备好显示。
   * @returns {void} 无返回值。
   */
  onReady?: () => void;
  reduced?: boolean;
  preview?: boolean;
  scene: "desktop" | "garden";
}

export type { IAvatarProps as default };
