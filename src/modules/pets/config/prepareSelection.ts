/** 存档读取与主进程外观保存共用同一套校验。 */
import config from "@/modules/pets/species/config";

import type IAvatarSelection from "../contracts/IAvatarSelection";
import resolveConfig from "../integration/resolveConfig";

/**
 * 校验单一绘制器的外观，只接收当前版本的参数。
 * @param selection 待提交的外观草稿。
 * @returns 可合并进最新宠物档案的外观。
 */
export default function prepareSelection(selection: IAvatarSelection): IAvatarSelection {
  if (selection?.active !== "procedural2d" || !selection.configs?.procedural2d
    || Object.keys(selection.configs).length !== 1 || JSON.stringify(selection).length > 65_536) {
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
