import imageFileName from "@/shared/utils/imageFileName";

import type ITransferImage from "../ITransferImage";
import type IImageFile from "./IImageFile";
import readResource from "./readResource";

/**
 * 为导入图片选择可复用或尚不存在的资源路径，同名异图顺延命名，重复导入保持稳定。
 * @param images 文件中携带的图片。
 * @param root 本机资源目录。
 * @returns 目标文件列表及原路径到新路径的映射，预览阶段不写入文件。
 */
export default async function resolveImages(images: ITransferImage[], root: string): Promise<{
  files: IImageFile[];
  paths: Map<string, string>;
}> {
  const files = new Map<string, IImageFile>();

  const paths = new Map<string, string>();

  async function resolveOne(image: ITransferImage): Promise<void> {
    const stamp = image.path.slice(-18, -4);

    const date = new Date(Number(stamp.slice(0, 4)), Number(stamp.slice(4, 6)) - 1, Number(stamp.slice(6, 8)), Number(stamp.slice(8, 10)), Number(stamp.slice(10, 12)), Number(stamp.slice(12, 14)));

    const origin = Number.isFinite(date.getTime()) ? date : new Date(2000, 0, 1);

    for (let offset = 0; ; offset++) {
      const path = offset === 0 ? image.path : `images/${imageFileName("png", origin, offset)}`;

      const reserved = files.get(path);

      if (reserved) {
        if (!Buffer.from(reserved.data).equals(image.data)) {
          continue;
        }

        reserved.keys = [
          ...new Set([
            ...reserved.keys,
            ...image.keys
          ])
        ];
        paths.set(image.path, path);

        break;
      }

      // eslint-disable-next-line no-await-in-loop -- 顺序检查候选名称，不能覆盖本机或本批次中其他图片。
      const previous = await readResource(root, path);

      if (previous && !Buffer.from(previous).equals(image.data)) {
        continue;
      }

      files.set(path, {
        ...image,
        path,
        previous
      });
      paths.set(image.path, path);

      break;
    }
  }

  for (const image of images) {
    // eslint-disable-next-line no-await-in-loop -- 本批图片共享候选名称，必须按顺序预留。
    await resolveOne(image);
  }

  return {
    files: [
      ...files.values()
    ],
    paths
  };
}
