/**
 * 恢复截图选区的快捷键，兼容旧存档与跨平台导入。
 */
import normalizeOverlayShortcut from "./normalizeOverlayShortcut";
import selectionDefaults from "./selectionDefaults";

type TKeys = typeof selectionDefaults;

interface IResult {
  keys: TKeys;
  valid: boolean;
}

const actions = Object.keys(selectionDefaults) as (keyof TKeys)[];

/**
 * 优先保留有效的自定义按键，再对缺失或冲突的项逐一尝试本机值、默认值和备用键。
 * @param input 存档中的五个按键，旧版存档可省略此项。
 * @param mac 是否按 macOS 的按键规则校验。
 * @param reserved 已经用于唤起和刷新的按键。
 * @param local 跨平台导入时的本机按键，默认使用出厂值。
 * @returns 完整按键和是否无需修复的标记，主动保存时须拒绝需要修复的输入。
 */
export default function resolveSelectionKeys(input: unknown, mac: boolean, reserved: string[], local = selectionDefaults): IResult {
  const values = input && typeof input === "object" && !Array.isArray(input) ? input as Partial<TKeys> : {};

  const keys = {
    ...selectionDefaults
  };

  const used = new Set(reserved);

  const missing = actions.filter(action => {
    const value = normalizeOverlayShortcut(values[action], mac);

    if (!value || used.has(value)) {
      return true;
    }

    keys[action] = value;
    used.add(value);

    return false;
  });

  for (const action of missing) {
    const standard = selectionDefaults[action];

    let value = used.has(local[action]) ? standard : local[action];

    // 旧全局截图键可能已占用 Esc 或方向键。最多六个其他动作，不会用尽备用键。
    for (let index = 6; used.has(value); index++) {
      value = `F${index}`;
    }

    keys[action] = value;
    used.add(value);
  }

  return {
    keys,
    valid: input === undefined || missing.length === 0
  };
}
