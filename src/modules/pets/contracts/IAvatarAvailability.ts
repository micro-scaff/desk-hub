/**
 * 模块环境检查结果。不可用时提供可展示的原因，真实画布或解码故障由实例上报。
 */
interface IAvatarAvailability {
  available: boolean;
  reason?: string;
}

export type { IAvatarAvailability as default };
