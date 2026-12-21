import {
  useState
} from "react";
import type {
  KeyboardEvent
} from "react";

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

/** 录制区独占按键，避免触发窗口内的工具搜索和其他快捷键。 */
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

    const invalid = next ? validate(next) : "暂不支持该组合，请尝试其他按键或手动设置";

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
