import {
  useEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

// 限制同时解码的原始视频数，避免长列表一次占用多个高清解码器。
const pending = new Set<() => void>();

const decoding = new Set<HTMLVideoElement>();

function drain(): void {
  for (const next of pending) {
    if (decoding.size >= 2) {
      break;
    }

    pending.delete(next);
    next();
  }
}

function draw(canvas: HTMLCanvasElement, video: HTMLVideoElement): void {
  const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);

  const width = video.videoWidth * scale;

  const height = video.videoHeight * scale;

  canvas.getContext("2d")?.drawImage(video, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
}

function observeFrame(canvas: HTMLCanvasElement, url: string): () => void {
  let video: HTMLVideoElement | undefined;

  let timer: number | undefined;

  function release(): void {
    pending.delete(load);

    if (!video) {
      return;
    }

    window.clearTimeout(timer);
    video.removeEventListener("loadeddata", loaded);
    video.removeEventListener("error", finish);
    video.removeAttribute("src");
    video.load();
    decoding.delete(video);
    video = undefined;
    queueMicrotask(drain);
  }

  const observer = new IntersectionObserver(entries => {
    if (!entries.at(-1)?.isIntersecting) {
      release();
    } else if (!video) {
      pending.add(load);
      queueMicrotask(drain);
    }
  });

  function finish(): void {
    observer.disconnect();
    observer.takeRecords();
    release();
  }

  function loaded(): void {
    try {
      if (video?.videoWidth && video.videoHeight) {
        draw(canvas, video);
      }
    } finally {
      finish();
    }
  }

  function load(): void {
    video = document.createElement("video");
    decoding.add(video);
    video.muted = true;
    video.preload = "auto";
    video.addEventListener("error", finish);
    video.addEventListener("loadeddata", loaded);
    timer = window.setTimeout(finish, 8000);
    video.src = url;
  }

  observer.observe(canvas);

  return finish;
}

/**
 * 仅加载可见录屏的首帧，绘制完成、移出视口或组件卸载后释放视频。
 * @param url 录屏预览地址，纯音频时为空。
 * @returns 接收缩略图的画布引用。
 */
export default function useThumbnail(url: string): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;

    if (!url || !canvas) {
      return;
    }

    return observeFrame(canvas, url);
  }, [
    url
  ]);

  return ref;
}
