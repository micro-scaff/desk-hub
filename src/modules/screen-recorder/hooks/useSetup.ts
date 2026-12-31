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

  const requestRef = useRef(0);

  const source = sources.find(s => {
    return s.id === value.sourceId;
  });

  const refresh = useCallback(async (windows:boolean, initial = false):Promise<void> => {
    const id = ++requestRef.current;

    const list = await api.sources(windows);

    if(id !== requestRef.current) {
      return;
    }

    setSources(list);
    setOptions(old => {
      if(list.some(s => {
        return s.id === old.sourceId;
      })) {
        return old;
      }

      return {
        ...old,
        sourceId: initial ? list[0]?.id ?? "" : "",
        masks: [],
        region: undefined
      };
    });

    if(list.length === 0) {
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

  function change(patch:Partial<typeof value>):void {
    const next = {
      ...value,
      ...patch
    };

    if (!patch.preset && [
      patch.fps,
      patch.height,
      patch.bitrate,
      patch.mic,
      patch.system,
      patch.duck,
      patch.auto,
      patch.highlight,
      patch.clicks
    ].some(item => {
      return item !== undefined;
    })) {
      next.preset = "custom";
    }

    if(next.mode !== value.mode) {
      next.region = undefined;
      next.masks = [];

      if(next.mode === "window" || value.mode === "window") {
        next.sourceId = "";
        setSources([]);
      }

      next.appAudio = false;
    }

    if(next.mode === "audio") {
      next.camera = false;
      next.burnLive = false;
    }

    if (patch.micId !== undefined && patch.micId !== micId) {
      void devices.choose({
        micId: patch.micId
      });
    }

    setOptions(next);
  }

  function preset(name:string):void {
    change(presetOptions(name));
  }

  return {
    value,
    change,
    source,
    sources,
    refresh,
    preset
  };
}
