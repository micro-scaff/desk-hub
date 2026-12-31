/**
 * 使用独立静音媒体元素解码视频，防止预览音频回送到系统回环。
 * @param stream 含活动视频轨的屏幕或摄像头。
 * @returns 首帧可用的视频元素，源无法播放或超时则拒绝。
 */
export default async function playVideo(stream: MediaStream): Promise<HTMLVideoElement> {
  const video = document.createElement("video");

  const [
    track
  ] = stream.getVideoTracks();

  if (!track || track.readyState !== "live") {
    throw new Error("没有可用的视频画面，请重新选择录制源。");
  }

  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([
    track
  ]);
  let timeout: number | undefined;

  try {
    await Promise.race([
      video.play(),
      new Promise<never>((_resolve, reject) => {
        timeout = window.setTimeout(() => {
          reject(new Error("视频源未返回画面，请检查系统权限后重试。"));
        }, 15_000);
      })
    ]);

    return video;
  } catch (error) {
    video.srcObject = null;

    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
