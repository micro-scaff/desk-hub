/** 仅声明本项目读写的模型属性，完整接口由锁定版本的上游源码定义。 */
interface IMocModel {
  parameters: {
    ids: string[];
    defaults: Float32Array;
  };
  meshes: {
    ids: string[];
    triangles: Uint16Array[];
    uvs: Float32Array[];
  };
}

/** 从本地 MOC3 字节加载模型。 */
declare function loadMoc(data: ArrayBuffer | ArrayBufferView): IMocModel;

/** 每个视图独立持有的一组骨骼及网格状态。 */
declare class ModelInstance {
  readonly model: IMocModel;

  readonly drawableVertices: Float32Array[];

  readonly drawableVisible: Uint8Array;

  readonly drawableOpacity: Float32Array;

  readonly parameterValues: Float32Array;

  constructor(model: IMocModel);

  evaluate(): void;
}

/** 带模型约束的动作参数。 */
declare class AnimationValues {
  readonly values: Float32Array;

  constructor(model: IMocModel);

  restore(): void;

  set(id: string, value: number, weight?: number): void;

  add(id: string, value: number, weight?: number): void;
}

/** 每帧采样的模型动作曲线。 */
interface ICurve {
  id: string;
}

/** 解析动作文件中的参数轨道与循环时间。 */
declare function parseMotion(input: unknown): {
  curves: ICurve[];
  duration: number;
  restricted: boolean;
};

/** 按动作内的秒数采样轨道。 */
declare function evaluateCurve(curve: ICurve, seconds: number, restricted: boolean): number;

/** 读取表情叠加参数。 */
declare function parseExpression(input: unknown): {
  parameters: {
    id: string;
    value: number;
  }[];
};

/** 读取摆锤配置。 */
declare function parsePhysics(input: unknown): {
  settings: unknown[];
};

/** 基于当前模型状态逐帧计算耳朵和尾尖的惯性。 */
declare class PhysicsRig {
  constructor(file: ReturnType<typeof parsePhysics>, values: AnimationValues);

  frame(delta: number): void;
}

export type { IMocModel as MocModel };
export {
  loadMoc, ModelInstance, AnimationValues, parseMotion, evaluateCurve, parseExpression, parsePhysics, PhysicsRig
};
