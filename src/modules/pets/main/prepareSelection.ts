import type IAvatarSelection from "../contracts/IAvatarSelection";
import registry from "../integration/registry";
import resolveConfig from "../integration/resolveConfig";

type TCommits = Partial<Record<IAvatarSelection["active"], (parameters: unknown) => Promise<void>>>;

/**
 * 主进程校验所选形象，并保存各类型草稿引用的资源。保留未选中的未知版本供后续恢复。
 * @param selection 待提交的整份形象选择。
 * @param commits 需要持久化资源的模块提供的提交方法。
 * @returns 可合并进宠物档案的形象选择。
 */
export default async function prepareSelection(selection: IAvatarSelection, commits: TCommits): Promise<IAvatarSelection> {
  if (!selection || !registry.has(selection.active) || !selection.configs
    || typeof selection.configs !== "object" || Array.isArray(selection.configs)
    || JSON.stringify(selection).length > 65_536) {
    throw new Error("形象配置无效");
  }

  const {
    active, configs
  } = selection;

  const current = resolveConfig(registry.configs[active], configs[active]);

  if (!current) {
    throw new Error("外观参数无效");
  }

  const prepared = {
    ...configs,
    [active]: current
  };

  await Promise.all(registry.ids.map(async id => {
    const commit = commits[id];

    if (commit && prepared[id] !== undefined) {
      const resolved = resolveConfig(registry.configs[id], prepared[id]);

      if (resolved) {
        await commit(resolved.parameters);
      }
    }
  }));

  return {
    active,
    configs: prepared
  };
}
