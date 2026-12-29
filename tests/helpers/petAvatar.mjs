import config from "@/modules/pets/procedural2d/config";

/**
 * 生成独立的卡通外观存档，供保存、迁移和导出测试使用。
 * @param kind 宠物身份。
 * @param changes 覆盖默认值的外观参数。
 * @returns 当前版本的完整 2D 配置。
 */
export default function petAvatar(kind = "cat", changes = {}) {
  return {
    active: "procedural2d",
    configs: {
      procedural2d: {
        version: config.version,
        parameters: {
          ...config.defaults(kind),
          ...changes
        }
      }
    }
  };
}
