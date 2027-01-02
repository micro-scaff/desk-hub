/** 导出当前版本支持的宠物外观参数。 */
import schema from "@/modules/pets/species/config";
import resolveConfig from "@/modules/pets/integration/resolveConfig";
import type IAvatarSelection from "@/modules/pets/contracts/IAvatarSelection";

import pickFields from "./pickFields";

/**
 * 仅导出复现卡通外观所需的版本、种子和配色等参数。
 * @param avatar 原有外观偏好。
 * @returns 可迁移的卡通外观，尚未配置时省略该字段。
 */
export default function projectAvatar(avatar?: IAvatarSelection): IAvatarSelection | undefined {
  const config = avatar?.active === "procedural2d" ? resolveConfig(schema, avatar.configs?.procedural2d) : undefined;

  if (!config) {
    return;
  }

  return {
    active: "procedural2d",
    configs: {
      procedural2d: {
        version: config.version,
        parameters: pickFields(config.parameters, [
          "generator",
          "seed",
          "fluffy",
          "intensity",
          "pattern",
          "base",
          "ink",
          "eyes",
          "nose",
          "chest",
          "belly",
          "paws",
          "tip"
        ])
      }
    }
  };
}
