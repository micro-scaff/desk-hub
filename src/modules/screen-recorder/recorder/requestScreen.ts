/**
 * 请求主进程已经确认的录制源。窗口专用音频在独立通道获取，不能请求全局回环。
 * @param fps 采集帧率，纯音频时只需占位视频。
 * @param loopback 是否请求录制设备当前播放的全部声音。
 * @returns 显示器或窗口采集流。
 */
export default async function requestScreen(fps: number, loopback: boolean): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: {
      width: {
        ideal: 7680
      },
      height: {
        ideal: 4320
      },
      frameRate: {
        ideal: fps,
        max: fps
      }
    },
    audio: loopback && {
      autoGainControl: false,
      echoCancellation: false,
      noiseSuppression: false
    }
  });
}
