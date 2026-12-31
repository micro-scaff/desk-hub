import type {
  RefObject
} from "react";

/**
 * 预览画面、片段轨道和字幕定位共同使用的播放状态。
 */
interface IPlayer {
  videoRef: RefObject<HTMLVideoElement | null>;
  systemRef: RefObject<HTMLAudioElement | null>;
  micRef: RefObject<HTMLAudioElement | null>;
  playing: boolean;
  time: number;
  rate: number;
  play: () => Promise<void>;
  pause: () => void;
  seek: (seconds: number) => void;
  speed: (rate: number) => void;
}

export default IPlayer;
