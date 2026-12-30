/**
 * 处理跨进程传来的图片前先检查字节数，解码后的像素上限由各处理流程负责。
 * @param bytes 从渲染进程收到的图片数据。
 * @returns {void} 无返回值。
 */
export default function validateImage(bytes: Uint8Array): void {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > 120 * 1024 * 1024) {
    throw new Error("图片为空或过大，请选择 120 MB 以内的图片。");
  }
}
