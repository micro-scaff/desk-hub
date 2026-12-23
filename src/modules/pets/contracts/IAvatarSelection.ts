/**
 * 单只宠物的形象偏好。各类型保留最近配置，临时降级不覆盖首选。
 */
interface IAvatarSelection {
  active: "image" | "procedural2d" | "model3d";
  configs: Partial<Record<IAvatarSelection["active"], {
    version: number;
    parameters: unknown;
  }>>;
}

export type { IAvatarSelection as default };
