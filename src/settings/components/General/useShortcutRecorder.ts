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
  refresh: boolean;
  busy: boolean;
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
 * 录制区独占按键，避免触发窗口内的工具搜索和其他快捷键。
 * @param props 录制条件及校验回调。
 * @param props.refresh 是否录制浮层刷新快捷键。
 * @param props.busy 设置是否正在保存。
 * @param props.validate 返回冲突或格式错误提示的校验函数。
 * @param props.accept 接受有效按键组合的回调。
 * @returns 录制状态、错误提示和录制事件处理函数。
 */
export default function useShortcutRecorder({
  refresh, busy, validate, accept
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

    // Mac 上可按住 Fn 切换到功能键行。浮层只接收到 F 键本身。
    const functionKey = refresh && (/^F\d+$/u).test(event.code || event.key);

    const fn = mac && !functionKey && (event.getModifierState("Fn") || window.deskHub.fnPressed());

    const next = keyCombination(event, mac, fn);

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
