import type {
  JSX
} from "react";

import {
  Pin,
  PinOff,
  Minimize2,
  Maximize2,
  Crop,
  MoreHorizontal,
  X,
  Copy
} from "lucide-react";

import type IPinState from "../../types/IPinState";
import type TPinCommand from "../../types/TPinCommand";
import styles from "./PinToolbar.module.css";

interface IProps {
  state: IPinState;
  run: (action: TPinCommand) => Promise<void>;
}

export default function PinToolbar({
  state, run
}: IProps): JSX.Element {
  const actions: Array<{
    title: string;
    command: TPinCommand;
    icon: typeof Pin;
  }> = [
    {
      title: state.pinned ? "取消置顶 (T)" : "始终置顶 (T)",
      command: "toggle",
      icon: state.pinned ? Pin : PinOff
    },
    state.card
      ? {
        title: "复制内容",
        command: "copy",
        icon: Copy
      }
      : {
        title: "裁剪图片",
        command: "crop",
        icon: Crop
      },
    {
      title: state.thumb ? "还原缩略图 (M)" : "快速缩略 (M)",
      command: "thumb",
      icon: state.thumb ? Maximize2 : Minimize2
    },
    {
      title: "更多贴图操作",
      command: "edit",
      icon: MoreHorizontal
    },
    {
      title: "关闭贴图 (Esc)",
      command: "close",
      icon: X
    }
  ];

  return (
    <div
      role="toolbar"
      aria-label="贴图工具"
      className={styles.actions}>
      {actions.map(({
        title, command, icon
      }) => {
        const Icon = icon;

        return (
          <button
            key={command}
            type="button"
            title={title}
            aria-label={title}
            data-action={command}
            aria-pressed={command === "toggle" ? state.pinned : undefined}
            onClick={() => {
              void run(command);
            }}>
            <Icon aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
