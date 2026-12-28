import markdownPng from "@/shared/markdown/main/markdownPng";

import type ISnapshot from "../ISnapshot";
import type ITransferImage from "../ITransferImage";
import imageReferences from "./imageReferences";
import readResource from "./readResource";

/**
 * 读取已保存正文的本地原图，缺失图片继续保留正文引用，不访问网络图片。
 * @param snapshot 本次导出的数据。
 * @param root 本机资源目录。
 * @returns 去重后的 PNG 原图及所属类别。
 */
export default async function collectImages(snapshot: ISnapshot, root: string): Promise<ITransferImage[]> {
  const images: ITransferImage[] = [];

  for (const [
    path,
    keys
  ] of imageReferences(snapshot)) {
    // eslint-disable-next-line no-await-in-loop -- 逐张验证图片，避免同时解码多份像素缓冲区。
    const data = await readResource(root, path);

    if (data) {
      // eslint-disable-next-line no-await-in-loop -- 原图验证和读取保持顺序。
      await markdownPng.verify(data);
      images.push({
        path,
        data,
        keys
      });
    }
  }

  return images;
}
