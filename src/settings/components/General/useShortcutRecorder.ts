/**
 * 管理设置页的快捷键录制、校验与提交。
 */
import {
  useState
} from "react";
import type {
  KeyboardEvent
} from "react";

import t from "@/i18";

import keyCombination from "../../schema/keyCombination";

const modifier = /^(?:Shift|Control|Alt|AltGraph|Meta|Fn)$/;

interface IOptions {
  busy: boolean;
  local: boolean;
  validate: (value: string) => string;
  accept: (next: string) => void;
}

interface IRecorder {
  recording: boolean;
  error: string;
  stop: () => void;
  record: (event: KeyboardEvent<HTMLButtonElement>) => void;
  toggle: () => void;
}

/**
 * 录制区独占按键，避免触发窗口内的其他操作。
 * @param props 录制条件及校验回调。
 * @param props.busy 设置是否正在保存。
 * @param props.local 是否录制窗口内生效的快捷键。
 * @param props.validate 返回冲突或格式错误提示的校验函数。
 * @param props.accept 接受有效按键组合的回调。
 * @returns 录制状态、错误提示和录制事件处理函数。
 */
export default function useShortcutRecorder({
  busy, local, validate, accept
}: IOptions): IRecorder {
  const [
    recording,
    setRecording
  ] = useState(false);

  const [
    error,
    setError
  ] = useState("");

  function stop(): void {
    setRecording(false);
    setError("");
  }

  /**
   * 解析主键事件，仅在录制全局截图快捷键时启用实体 Fn + F1。
   * @param event 录制按钮收到的键盘事件。
   * @returns {void} 无返回值。
   */
  function record(event: KeyboardEvent<HTMLButtonElement>): void {
    if (!recording || busy || event.key === "Tab" || event.nativeEvent.isComposing) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.key === "Escape") {
      stop();

      return;
    }

    if (event.repeat || modifier.test(event.key) || event.code === "Fn") {
      return;
    }

    const {
      mac
    } = window.deskHub;

    const next = keyCombination(event, mac, local ? false : () => {
      return mac && (event.getModifierState("Fn") || window.deskHub.fnPressed());
    }, local ? undefined : () => {
      return window.deskHub.fnPressed(true);
    });

    const invalid = next ? validate(next) : t("common:shortcutRetry");

    if (!next || invalid) {
      setError(invalid);

      return;
    }

    stop();
    accept(next);
  }

  return {
    recording,
    error,
    stop,
    record,
    toggle: () => {
      setError("");
      setRecording(!recording);
    }
  };
}
