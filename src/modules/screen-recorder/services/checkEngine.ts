import message from "../utils/message";

/**
 * 录前和录后共用离线字幕可用性检查，缺失时提示用户可执行的操作。
 * @returns 已找到本地字幕资源时完成，否则抛出对应提示。
 */
export default async function checkEngine(): Promise<void> {
  const {
    cli, model
  } = await window.deskHub.recorder.engine();

  if (!cli || !model) {
    throw new Error(message(cli ? "waitEngine" : "missing"));
  }
}
