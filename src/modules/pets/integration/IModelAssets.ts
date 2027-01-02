/** 声明分层模型在两种绘制引擎中共用的资源。 */

/** 加速渲染按地址读清单，二维引擎从打包模块读取同一份数据。 */
interface IModelAssets {
  atlas: string;
  texture: string;
  fallback: string;
  manifest: () => Promise<unknown>;
}

export type { IModelAssets as default };
