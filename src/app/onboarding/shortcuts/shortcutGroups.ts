import t from "@/i18";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import type IShortcutProps from "./IShortcutProps";

interface IAction {
  name: string;
  keys: string[];
  alternative?: string[];
}

interface IGroup {
  scope: string;
  status?: string;
  actions: IAction[];
}

interface IShortcuts {
  capture: IGroup;
  search: IGroup;
  workspace: IGroup[];
  editing: IGroup[];
  disabledTools: string[];
}

function keycaps(keys: string, mac: boolean): string[] {
  return keys.split("+").map(key => {
    if ((/^(?:Space|Volume\w+|Media\w+)$/u).test(key)) {
      return t(`guideKeys:${key}`);
    }

    const name = shortcutLabel(key, mac);

    return key.startsWith("num") ? t("guideKeys:keypad", {
      key: name.slice(-1)
    }) : name;
  });
}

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
 * @param props.alternateSearch 搜索是否需要额外按下 Shift。
 * @param mac 当前是否为 macOS。
 * @returns 快捷键分组、截图与搜索提示及已停用的相关工具。
 */
export default function shortcutGroups({
  prefs, available, alternateSearch
}: IShortcutProps, mac: boolean): IShortcuts {
  const {
    enabled, shortcut, refreshShortcut
  } = prefs;

  function action(name: string, keys: string, alternative?: string): IAction {
    return {
      name,
      keys: keycaps(keys, mac),
      alternative: alternative ? keycaps(alternative, mac) : undefined
    };
  }

  const command = mac ? "Command" : "Control";

  const disabled = t("guideKeys:disabled");

  const capture = group(
      t("guideKeys:global"),
      enabled.screenshot ? (available ? undefined : t("guideKeys:unregistered")) : disabled,
      action(t("guideKeys:capture"), shortcut)
  );

  const search = group(
      t("guideKeys:main"),
      undefined,
      action(t("guideKeys:search"), `${command}+${alternateSearch ? "Shift+" : ""}K`)
  );

  // 普通截图和滚动截图共用标注、输出和贴图功能，只有普通截图支持刷新。
  const editorStatus = enabled.screenshot || enabled.scroll ? undefined : disabled;

  const agendaStatus = enabled.calendar === enabled.tasks
    ? (enabled.calendar ? undefined : disabled)
    : t("guideKeys:toolDisabled", {
      tool: t(enabled.calendar ? "tools:tasks" : "tools:calendar")
    });

  return {
    capture,
    search,
    disabledTools: [
      !enabled.scroll && t("tools:scroll"),
      !enabled.ocr && t("tools:ocr")
    ].filter((name): name is string => {
      return Boolean(name);
    }),
    workspace: [
      capture,
      search,
      group(t("guideKeys:standard"), enabled.screenshot ? undefined : disabled, action(t("guideKeys:refresh"), refreshShortcut)),
      group(t("guideKeys:overlay"), editorStatus, action(t("guideKeys:cancel"), "Escape")),
      group(t("guideKeys:pin"), editorStatus, action(t("guideKeys:close"), "Escape")),
      group(t("guideKeys:agenda"), agendaStatus, action(t("common:save"), `${command}+S`))
    ],
    editing: [
      group(
          t("guideKeys:editor"),
          editorStatus,
          action(t("guideKeys:copy"), "Enter", `${command}+C`),
          action(t("guideKeys:saveAs"), `${command}+S`),
          action(t("guideKeys:quick"), `${command}+Shift+S`),
          action(t("guideKeys:pinImage"), `${command}+P`, "F3")
      ),
      group(
          t("guideKeys:annotations"),
          editorStatus,
          action(t("common:undo"), `${command}+Z`),
          action(t("common:redo"), `${command}+Shift+Z`)
      )
    ]
  };
}
