/**
 * 根据截图工具的可用性和当前按键配置生成引导内容。
 */
import t from "@/i18";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import type IShortcutProps from "./IShortcutProps";

interface IAction {
  name: string;
  keys: string[];
}

interface IGroup {
  scope: string;
  status?: string;
  actions: IAction[];
}

interface IShortcuts {
  capture: IGroup;
  workspace: IGroup[];
  precision: IGroup;
  disabledTools: string[];
}

/**
 * 组合单个生效场景的快捷键及停用提示。
 * @param scope 快捷键的生效场景。
 * @param status 工具停用或注册失败时的提示。
 * @param actions 当前场景下支持的快捷操作。
 * @returns 供引导展示的单组快捷键。
 */
function group(scope: string, status: string | undefined, ...actions: IAction[]): IGroup {
  return {
    scope,
    status,
    actions
  };
}

/**
 * 根据系统、用户设置和注册状态生成引导内只读的快捷键分组。
 * @param props 主窗口使用的快捷键配置。
 * @param props.prefs 用户设置。
 * @param props.available 全局截图快捷键注册结果。
 * @param mac 当前是否为 macOS。
 * @returns 截图快捷键分组及已停用的相关工具。
 */
export default function shortcutGroups({
  prefs, available
}: IShortcutProps, mac: boolean): IShortcuts {
  const {
    enabled, shortcut, refreshShortcut, selectionKeys
  } = prefs;

  /**
   * 为操作名称附上用户设置中的实际按键。
   * @param name 已翻译的操作名称。
   * @param keys 当前使用的按键组合。
   * @returns 快捷键列表中的一个操作。
   */
  function action(name: string, keys: string): IAction {
    return {
      name,
      keys: keys.split("+").map(key => {
        return shortcutLabel(key, mac);
      })
    };
  }

  const disabled = t("guideKeys:disabled");

  const capture = group(
      t("guideKeys:global"),
      enabled.screenshot ? (available ? undefined : t("guideKeys:unregistered")) : disabled,
      action(t("guideKeys:capture"), shortcut)
  );

  // 普通截图和滚动截图都支持取消与精确取点，只有普通截图支持刷新。
  const overlayStatus = enabled.screenshot || enabled.scroll ? undefined : disabled;

  return {
    capture,
    disabledTools: [
      !enabled.scroll && t("tools:scroll"),
      !enabled.ocr && t("tools:ocr")
    ].filter((name): name is string => {
      return Boolean(name);
    }),
    workspace: [
      capture,
      group(t("guideKeys:standard"), enabled.screenshot ? undefined : disabled, action(t("guideKeys:refresh"), refreshShortcut)),
      group(t("guideKeys:overlay"), overlayStatus, action(t("guideKeys:cancel"), selectionKeys.cancel))
    ],
    precision: group(
        t("guideKeys:precision"),
        overlayStatus,
        action(t("guideKeys:up"), selectionKeys.up),
        action(t("guideKeys:down"), selectionKeys.down),
        action(t("guideKeys:left"), selectionKeys.left),
        action(t("guideKeys:right"), selectionKeys.right)
    )
  };
}
