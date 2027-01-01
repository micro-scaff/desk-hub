/**
 * 为每个摄像头保留最近一帧的裁剪结果，合成器始终按录屏节奏取用。
 */
interface IFrame {
  context: CanvasRenderingContext2D;
  pending: number;
  updated: number;
  decoded: number;
  dirty: boolean;
  circle: boolean;
  sourceWidth: number;
  sourceHeight: number;
}

const frames = new WeakMap<HTMLVideoElement, IFrame | null>();

/**
 * 建立独立的小尺寸画布。通知只标记有新帧，避免在回调里积压绘制任务。
 * @param camera 摄像头视频元素。
 * @returns {void} 无返回值。
 */
function watch(camera: HTMLVideoElement): void {
  const context = document.createElement("canvas").getContext("2d");

  if (!context) {
    frames.set(camera, null);

    return;
  }

  const frame: IFrame = {
    context,
    pending: 0,
    updated: -Infinity,
    decoded: 0,
    dirty: true,
    circle: false,
    sourceWidth: 0,
    sourceHeight: 0
  };

  /**
   * 注册单次帧回调，若当前运行时拒绝注册则在本次会话中直接采样。
   * @returns {void} 无返回值。
   */
  function subscribe(): void {
    try {
      frame.pending = camera.requestVideoFrameCallback(received);
    } catch {
      frames.set(camera, null);
    }
  }

  /**
   * 只订阅下一帧，摄像头切换后忽略迟到的通知。
   * @returns {void} 无返回值。
   */
  function received(): void {
    if (frames.get(camera) !== frame) {
      return;
    }

    frame.dirty = true;
    frame.updated = performance.now();
    subscribe();
  }

  frames.set(camera, frame);
  subscribe();
}

/**
 * 管理摄像头画面缓存，后台帧通知停顿时回退到直接采样。
 */
const cameraFrames = {

  /**
   * 获取可用的裁剪缓存，帧回调被后台节流时不复用陈旧画面。
   * @param camera 当前解码视频。
   * @returns 可用的缓存，通知尚未到达或已停顿时返回空。
   */
  read(camera: HTMLVideoElement): IFrame | undefined {
    if (!camera.requestVideoFrameCallback || !camera.cancelVideoFrameCallback) {
      return undefined;
    }

    if (!frames.has(camera)) {
      watch(camera);
    }

    const frame = frames.get(camera);

    if (!frame || performance.now() - frame.updated > 50 || frame.context.isContextLost?.()) {
      return undefined;
    }

    // 摄像头已经解码出新帧时，合成时钟可能比对应的帧通知更早触发。
    const decoded = camera.getVideoPlaybackQuality?.().totalVideoFrames;

    if (decoded && decoded !== frame.decoded) {
      frame.decoded = decoded;
      frame.dirty = true;
    }

    return frame;
  },

  /**
   * 取消订阅并清空像素，避免旧画面影响下一台设备。
   * @param camera 即将关闭的摄像头。
   * @returns {void} 无返回值。
   */
  release(camera: HTMLVideoElement): void {
    const frame = frames.get(camera);

    frames.delete(camera);

    if (frame) {
      camera.cancelVideoFrameCallback(frame.pending);
      frame.context.canvas.width = 0;
      frame.context.canvas.height = 0;
    }
  }
};

export default cameraFrames;
