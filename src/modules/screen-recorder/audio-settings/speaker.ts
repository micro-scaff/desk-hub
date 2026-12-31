/**
 * 将试录和编辑播放切换到用户确认的输出设备，不修改系统默认值。
 * @param element 待播放的音视频元素。
 * @param speakerId 选定的设备标识，空字符串表示系统默认。
 * @returns 切换完成后返回，设备移除或权限失效时拒绝播放。
 */
export default async function speaker(element: HTMLMediaElement, speakerId: string): Promise<void> {
  if (speakerId !== (element.sinkId ?? "")) {
    await element.setSinkId(speakerId);
  }
}
