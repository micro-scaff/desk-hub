import {
  useEffect,
  useRef,
  useState
} from "react";

import type {
  IAudioCheck
} from "../types";
import checkMicrophone from "../services/audio/checkMicrophone";
import inputError from "../utils/audio/inputError";
import playSample from "../services/audio/playSample";
import testTone from "../utils/audio/testTone";

type TMode = "mic" | "speaker";

interface IResult {
  key: string;
  error?: boolean;
}

interface IProgress {
  mode: TMode;
  key: string;
  level?: number;
  remaining?: number;
}

/**
 * 限制同一时刻只能进行一项检测，在切换设备、隐藏或关闭面板时立即取消。
 * @param settings 设备与检测互斥配置。
 * @param refresh 授权成功后重新获取设备名称。
 * @returns 当前检测、最近一次结果和开始或停止检测的方法。
 */
export default function useDetection(settings: IAudioCheck, refresh: () => Promise<void>): {
  progress?: IProgress;
  results: Partial<Record<TMode, IResult>>;
  reset: () => void;
  toggle: (mode: TMode) => void;
} {
  const [
    results,
    setResults
  ] = useState<Partial<Record<TMode, IResult>>>({});

  const [
    progress,
    setProgress
  ] = useState<IProgress>();

  const jobRef = useRef<AbortController | undefined>(undefined);

  const {
    active, disabled, micId, speakerId
  } = settings;

  useEffect(() => {
    function cancel(): void {
      jobRef.current?.abort();
    }

    function check(): void {
      if (document.hidden) {
        cancel();
      }
    }

    document.addEventListener("visibilitychange", check);

    return () => {
      document.removeEventListener("visibilitychange", check);
      cancel();
    };
  }, [
    active,
    disabled,
    micId,
    speakerId
  ]);

  async function run(mode: TMode, signal: AbortSignal): Promise<IResult> {
    let playing = mode === "speaker";

    let peak = 0;

    let started = false;

    try {
      if (playing) {
        await playSample(testTone(), speakerId, signal);

        return {
          key: "audioCheckSpeakerDone"
        };
      }

      const sample = await checkMicrophone(settings, signal, (level, remaining) => {
        if (signal.aborted) {
          return;
        }

        if (!started) {
          started = true;
          void refresh();
        }

        peak = Math.max(peak, level);
        setProgress({
          mode,
          key: "audioCheckSpeak",
          level,
          remaining
        });
      });

      signal.throwIfAborted();

      if (peak < 0.1) {
        return {
          key: "audioCheckSilent",
          error: true
        };
      }

      playing = true;
      setProgress({
        mode,
        key: "audioCheckListening"
      });
      await playSample(sample, speakerId, signal);

      return {
        key: "audioCheckMicDone"
      };
    } catch (error) {
      return {
        key: playing ? "audioCheckPlaybackError" : inputError(error),
        error: true
      };
    }
  }

  function toggle(mode: TMode): void {
    if (jobRef.current) {
      jobRef.current.abort();

      return;
    }

    if (disabled || active === false || document.hidden) {
      return;
    }

    const controller = new AbortController();

    const {
      signal
    } = controller;

    jobRef.current = controller;
    settings.onBusyChange?.(true);
    setProgress({
      mode,
      key: mode === "speaker" ? "audioCheckPlaying" : "audioCheckAccess"
    });

    function finish(result?: IResult): void {
      jobRef.current = undefined;
      settings.onBusyChange?.(false);
      setProgress(undefined);
      setResults({
        ...results,
        [mode]: result
      });
    }

    signal.addEventListener("abort", () => {
      finish();
    }, {
      once: true
    });
    void run(mode, signal).then(result => {
      if (!signal.aborted) {
        finish(result);
      }
    });
  }

  return {
    progress,
    results,
    reset() {
      setResults({});
    },
    toggle
  };
}
