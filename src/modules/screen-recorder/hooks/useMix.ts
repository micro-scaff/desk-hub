import {
  useCallback,
  useEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import type {
  IDraft
} from "../types";
import useAudioSettings from "./useAudioSettings";
import speaker from "../services/audio/speaker";
import mixOutput from "../services/audio/mixOutput";

type TAudio = RefObject<HTMLAudioElement | null>;

/**
 * 在用户第一次播放时建立音轨增益节点，支持衰减以及最高两倍放大。
 * @param system 单独的系统音轨。
 * @param mic 单独的麦克风音轨。
 * @param draft 当前混音参数。
 * @returns 初始化及恢复音频上下文的方法。
 */
export default function useMix(system: TAudio, mic: TAudio, draft: IDraft): (video: HTMLVideoElement) => Promise<void> {
  const {
    speakerId
  } = useAudioSettings();

  const outputRef = useRef<ReturnType<typeof mixOutput> | undefined>(undefined);

  const contextRef = useRef<AudioContext | null>(null);

  const gainsRef = useRef<GainNode[]>([]);

  const apply = useCallback((): void => {
    const volumes = [
      draft.systemVolume,
      draft.micVolume
    ];

    for (const [
      index,
      node
    ] of gainsRef.current.entries()) {
      if (node) {
        node.gain.value = draft.originalMix ? 0 : volumes[index];
      }
    }
  }, [
    draft
  ]);

  useEffect(() => {
    apply();
  }, [
    apply
  ]);

  useEffect(() => {
    return () => {
      outputRef.current?.close();
      void contextRef.current?.close();
    };
  }, []);

  return async video => {
    await speaker(video, speakerId);

    if (!contextRef.current) {
      const audio = new AudioContext();

      contextRef.current = audio;
      outputRef.current = mixOutput(audio);

      for (const [
        index,
        ref
      ] of [
          system,
          mic
        ].entries()) {
        if (!ref.current) {
          continue;
        }

        const gain = audio.createGain();

        audio.createMediaElementSource(ref.current).connect(gain).connect(outputRef.current.destination);
        gainsRef.current[index] = gain;
      }

      apply();
    }

    await contextRef.current.resume();
    await outputRef.current?.route(speakerId);
  };
}
