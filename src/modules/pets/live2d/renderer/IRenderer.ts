/**
 * 单画布渲染会话。draw 接收分层颜色和向左标志，首帧等待着色器时返回 false。
 * dispose 释放该画布资源，模型由宿主单独释放。
 */
interface IRenderer {
  draw: (colors: Float32Array, left: boolean) => boolean;
  dispose: () => void;
}

export type { IRenderer as default };
