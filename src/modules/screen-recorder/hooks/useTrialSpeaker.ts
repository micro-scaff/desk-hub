import {
  useEffect,
  useState
} from "react";
import type {
  RefObject
} from "react";

import speaker from "../services/audio/speaker";
import useAudioSettings from "./useAudioSettings";

/**
 * 检查试听设备，仅在扬声器可用时允许回放，切换设备或离开页面即暂停。
 * @param videoRef 试录的播放元素。
 * @param active 录制页是否可见。
 * @returns 当前设备的就绪状态和切换失败标记。
 */
export default function useTrialSpeaker(videoRef: RefObject<HTMLVideoElement | null>, active: boolean): {
  ready: boolean;
  failed: boolean;
} {
  const {
    speakerId, ready: devicesReady
  } = useAudioSettings();

  const [
    ready,
    setReady
  ] = useState<string>();

  const [
    failed,
    setFailed
  ] = useState(false);

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !active || !devicesReady) {
      return;
    }

    let valid = true;

    function check(): void {
      if (document.hidden) {
        video?.pause();
      }
    }

    document.addEventListener("visibilitychange", check);
    void speaker(video, speakerId).then(() => {
      if (!valid) {
        return;
      }

      setReady(speakerId);
      setFailed(false);
    }).catch(() => {
      if (!valid) {
        return;
      }

      setReady(undefined);
      setFailed(true);
    });

    return () => {
      valid = false;
      document.removeEventListener("visibilitychange", check);
      video.pause();

      if (document.fullscreenElement?.contains(video)) {
        void document.exitFullscreen().catch(() => {

          // 窗口销毁或用户已退出全屏。
        });
      }
    };
  }, [
    active,
    devicesReady,
    speakerId,
    videoRef
  ]);

  return {
    ready: active && devicesReady && ready === speakerId,
    failed
  };
}
