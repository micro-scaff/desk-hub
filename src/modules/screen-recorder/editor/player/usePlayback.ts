import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";

import type IEdits from "../IEdits";
import type IPlayer from "./IPlayer";
import useMix from "./useMix";

/**
 * 以原片作为时钟同步两路音轨，播放时跳过剪去的部分，暂停后允许逐帧定位。
 * @param edits 编辑会话。
 * @param active 当前工具是否可见。
 * @returns 媒体引用、播放进度以及播放调节方法。
 */
export default function usePlayback(edits: IEdits, active: boolean): IPlayer {
  const {
    item, draft, report
  } = edits;

  const videoRef = useRef<HTMLVideoElement>(null);

  const systemRef = useRef<HTMLAudioElement>(null);

  const micRef = useRef<HTMLAudioElement>(null);

  const [
    playing,
    setPlaying
  ] = useState(false);

  const [
    time,
    setTime
  ] = useState(0);

  const [
    rate,
    setRate
  ] = useState(1);

  const enableMix = useMix(systemRef, micRef, draft);

  function pause(): void {
    videoRef.current?.pause();
    systemRef.current?.pause();
    micRef.current?.pause();
    setPlaying(false);
  }

  const seek = useCallback((next: number): void => {
    const seconds = Math.max(0, Math.min(item.duration, next));

    for (const ref of [
      videoRef,
      systemRef,
      micRef
    ]) {
      if (ref.current) {
        ref.current.currentTime = seconds;
      }
    }

    setTime(seconds);
  }, [
    item.duration
  ]);

  async function play(): Promise<void> {
    const source = videoRef.current;

    if (!source) {
      return;
    }

    const range = draft.ranges.find(part => {
      return part.end > time;
    });

    seek(range ? Math.max(time, range.start) : draft.ranges[0].start);

    try {
      await enableMix(source);

      const tracks = [
        source,
        systemRef.current,
        micRef.current
      ];

      speed(rate);
      await Promise.all(tracks.map(track => {
        return track?.play();
      }));
      setPlaying(!source.paused);
    } catch (error) {
      pause();

      if (!(error instanceof DOMException && error.name === "AbortError")) {
        const output = error instanceof DOMException && (error.name === "NotFoundError" || error.name === "NotAllowedError");

        report(t(output ? "recorder:outputError" : "recorder:editPlaybackError"));
      }
    }
  }

  useEffect(() => {
    if (!active) {
      videoRef.current?.pause();
    }
  }, [
    active
  ]);

  useEffect(() => {
    if (!playing) {
      return;
    }

    const timer = window.setInterval(() => {
      const source = videoRef.current;

      if (!source || source.ended || source.paused) {
        if (source?.ended) {
          setTime(item.duration);
        }

        pause();

        return;
      }

      const current = source.currentTime;

      const part = draft.ranges.find(range => {
        return range.end > current;
      });

      if (!part) {
        pause();
        seek(draft.ranges.at(-1)?.end ?? item.duration);
      } else if (current < part.start - 0.001) {
        seek(part.start);
      } else {
        setTime(current);

        for (const ref of [
          systemRef,
          micRef
        ]) {
          const audio = ref.current;

          if (audio && !audio.seeking && Math.abs(audio.currentTime - current) > 0.08) {
            audio.currentTime = current;
          }
        }
      }
    }, 40);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    seek,
    playing,
    draft.ranges,
    item.duration
  ]);

  function speed(value: number): void {
    for (const track of [
      videoRef.current,
      systemRef.current,
      micRef.current
    ]) {
      if (track) {
        track.playbackRate = value;
      }
    }

    setRate(value);
  }

  return {
    videoRef,
    systemRef,
    micRef,
    playing,
    time,
    seek,
    play,
    pause,
    rate,
    speed
  };
}
