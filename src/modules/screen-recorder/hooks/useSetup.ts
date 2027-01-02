/**
 * 协调录制选项、录制来源及预览配置的更新。
 */
import {
  useEffect,
  useCallback,
  useRef,
  useState
} from "react";

import type {
  ISettingsState,
  ISource,
  ISetup
} from "../types";
import presetOptions from "../utils/setup/presetOptions";
import config from "../utils/setup/config";
import mergeSetup from "../utils/setup/mergeSetup";
import devices from "../services/audio/devices";
import useAudioSettings from "./useAudioSettings";
import message from "../utils/message";

const api = window.deskHub.recorder;

/**
 * 保持来源选择与预设修改同步，切换源时忽略未完成的旧窗口枚举。
 * @param warn 错误提示。
 * @returns 录制配置、可用来源和操作方法。
 */
export default function useSetup(warn:ISetup["warn"]):ISettingsState {
  const [
    options,
    setOptions
  ] = useState(() => {
    return config();
  });

  const {
    micId, failed
  } = useAudioSettings();

  const value = {
    ...options,
    micId
  };

  useEffect(() => {
    if (failed) {
      warn(message("audioSaveError"));
    }
  }, [
    failed,
    warn
  ]);

  const [
    sources,
    setSources
  ] = useState<ISource[]>([]);

  const [
    needsAccess,
    setNeedsAccess
  ] = useState(false);

  const requestRef = useRef(0);

  const previousRef = useRef(options);

  useEffect(() => {
    const old = previousRef.current;

    previousRef.current = options;
    const changed = old.sourceId !== options.sourceId || old.region !== options.region || old.mode !== options.mode;

    if (changed && old.masks.length > 0 && options.masks.length === 0) {
      warn(message("maskSourceChanged"));
    }
  }, [
    options,
    warn
  ]);

  const source = sources.find(s => {
    return s.id === value.sourceId;
  });

  /**
   * 重新枚举来源，原来源丢失时同步清除其选区与遮挡。
   * @param windows 是否枚举窗口。
   * @param initial 首次加载时是否自动选择第一项。
   * @returns 来源列表更新完成。
   */
  const refresh = useCallback(async (windows:boolean, initial = false):Promise<void> => {
    const id = ++requestRef.current;

    let list: ISource[];

    let denied: boolean;

    try {
      list = await api.sources(windows);
      denied = windows && list.length === 0 && !await api.screenAccess(false);
    } catch (error) {
      if (id === requestRef.current) {
        warn(error);
      }

      return;
    }

    if (id !== requestRef.current) {
      return;
    }

    setNeedsAccess(denied);
    setSources(list);
    setOptions(old => {
      if(list.some(s => {
        return s.id === old.sourceId;
      })) {
        return old;
      }

      return mergeSetup(old, {
        sourceId: initial ? list[0]?.id ?? "" : ""
      });
    });

    if (!denied && list.length === 0) {
      warn(message("unknown"));
    }
  }, [
    warn
  ]);

  const windows = value.mode === "window";

  useEffect(() => {
    void refresh(windows, true).catch(warn);
  }, [
    windows,
    refresh,
    warn
  ]);

  /**
   * 将局部操作合并到最新状态，防止图片解码等旧回调覆盖已绘制的遮挡。
   * @param patch 本次修改的配置字段。
   * @returns {void} 无返回值。
   */
  function change(patch: Partial<typeof value>): void {
    if (patch.mode !== undefined && (patch.mode === "window") !== windows) {
      requestRef.current++;
      setNeedsAccess(false);
      warn("");
      setSources([]);
    }

    if (patch.micId !== undefined && patch.micId !== micId) {
      void devices.choose({
        micId: patch.micId
      });
    }

    setOptions(current => {
      return mergeSetup(current, patch, value);
    });
  }

  function preset(name:string):void {
    change(presetOptions(name));
  }

  return {
    value,
    change,
    source,
    sources,
    needsAccess,
    refresh,
    preset
  };
}
