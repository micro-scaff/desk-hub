import type ITransferImage from "../ITransferImage";

/**
 * 待恢复图片及预览时的本机内容，提交前再次核对以避免覆盖并发写入。
 */
interface IImageFile extends ITransferImage {
  previous: Uint8Array | null;
}

export type { IImageFile as default };
