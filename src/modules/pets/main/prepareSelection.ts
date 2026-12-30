import config from "@/modules/pets/species/config";

import type IAvatarSelection from "../contracts/IAvatarSelection";
import resolveConfig from "../integration/resolveConfig";

/**
 * 校验来自庭院的卡通外观，只接收当前版本可用的参数。
 * @param selection 待提交的外观草稿。
 * @returns 可合并进最新宠物档案的外观。
 */
export default function prepareSelection(selection: IAvatarSelection): IAvatarSelection {
  if (selection?.active !== "procedural2d" || JSON.stringify(selection).length > 65_536) {
    throw new Error("形象配置无效");
  }

  const current = resolveConfig(config, selection.configs?.procedural2d);

  if (!current) {
    throw new Error("外观参数无效");
  }

  return {
    active: "procedural2d",
    configs: {
      procedural2d: current
    }
  };
}
