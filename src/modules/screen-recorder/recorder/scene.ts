/**
 * 管理录屏期间的摄像头和水印资源。
 */
import type {
  IOptions
} from "../types";
import cameraFrames from "./cameraFrames";
import openCamera from "./openCamera";
import playVideo from "./playVideo";

interface IScene {
  options: IOptions;
  camera?: HTMLVideoElement;
  watermark?: HTMLImageElement;
  update: (next: IOptions, source?: HTMLVideoElement) => Promise<void>;
  close: () => void;
}

/**
 * 管理可更新的画中画和水印资源。摄像头关闭或初始化失败时立即释放设备。
 * @param initial 初始画面设置。
 * @param warning 摄像头意外断开的提示回调。
 * @returns 提供合成器读取的场景及资源管理接口。
 */
export default function scene(initial: IOptions, warning: (message: string) => void): IScene {
  let closed = false;

  let cameraId = "";

  let cameraStream: MediaStream | undefined;

  const current: IScene = {
    options: initial,
    update,
    close() {
      closed = true;
      release();
    }
  };

  /**
   * 取消旧摄像头的帧通知并释放采集设备。
   * @returns {void} 无返回值。
   */
  function release(): void {
    if (current.camera) {
      cameraFrames.release(current.camera);
      current.camera.srcObject = null;
      current.camera = undefined;
    }

    const tracks = cameraStream?.getTracks() ?? [];

    for (const track of tracks) {
      track.stop();
    }

    cameraStream = undefined;
  }

  /**
   * 更新叠加资源，仅在首次启用或切换设备时重新申请摄像头。
   * @param next 新的录制设置。
   * @param source 已解码的录制源，用于推算画中画的实际像素尺寸。
   * @returns 新资源可用并替换旧资源后完成。
   */
  async function update(next: IOptions, source?: HTMLVideoElement): Promise<void> {
    if (initial.mode === "audio") {
      return;
    }

    let {
      watermark
    } = current;

    if (!next.watermarkImage) {
      watermark = undefined;
    } else if (!watermark || current.options.watermarkImage !== next.watermarkImage) {
      if (!(/^(?:data:image\/|blob:)/iu).test(next.watermarkImage)) {
        throw new Error("请选择本地图片作为水印。");
      }

      watermark = new Image();
      watermark.src = next.watermarkImage;
      await watermark.decode();
    }

    if (!next.camera) {
      release();
    } else if (!closed && (!cameraStream?.active || cameraId !== next.cameraId)) {
      const stream = await openCamera(next, source);

      try {
        if (closed) {
          throw new Error("录制已结束。");
        }

        const video = await playVideo(stream);

        if (closed) {
          video.srcObject = null;

          throw new Error("录制已结束。");
        }

        release();
        cameraStream = stream;
        current.camera = video;
        ({
          cameraId
        } = next);
        stream.getVideoTracks()[0].addEventListener("ended", () => {
          if (cameraStream !== stream) {
            return;
          }

          release();
          warning("摄像头已断开，录屏将继续。");
        }, {
          once: true
        });
      } catch (error) {
        for (const track of stream.getTracks()) {
          track.stop();
        }

        throw error;
      }
    }

    current.options = next;
    current.watermark = watermark;
  }

  return current;
}
