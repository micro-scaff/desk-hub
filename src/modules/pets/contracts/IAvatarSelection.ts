/**
 * 保留存档和消息通道使用的外观结构，参数在绘制或提交前校验。
 */
interface IAvatarSelection {
  active: "procedural2d";
  configs: {
    procedural2d?: {
      version: number;
      parameters: unknown;
    };
  };
}

export type { IAvatarSelection as default };
