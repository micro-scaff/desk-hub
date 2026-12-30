import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import poses from "../../animation/previewPoses";

interface IManifest {
  Version: number;
  FileReferences: {
    Moc: string;
    Textures: string[];
    Physics: string;
    Expressions: {
      Name: string;
      File: string;
    }[];
    Motions: Record<string, { File: string }[]>;
  };
}

interface IBundle {
  setting: ArrayBuffer;
  moc: ArrayBuffer;
  files: Record<string, ArrayBuffer>;
}

/**
 * 只从随包文件表解析猫狗清单，将 JSON 转为官方框架需要的 UTF-8 缓冲区。
 * @param kind 物种目录。
 * @param files 同一目录内的 JSON 资源。
 * @param bytes 当前物种的 MOC3 文件。
 * @returns 可以跨画布复用的只读模型资源。
 */
export default function readBundle(kind: IAvatarProps["kind"], files: Record<string, unknown>, bytes: Uint8Array): IBundle {
  const name = `${kind}.model3.json`;

  const manifest = files[name] as IManifest;

  const refs = manifest?.FileReferences;

  if (manifest?.Version !== 3 || refs?.Moc !== `${kind}.moc3` || refs.Textures.length !== 1 ||
    refs.Textures[0] !== "texture.png" || refs.Expressions[0]?.Name !== "happy") {
    throw new Error("宠物模型引用错误");
  }

  // 先排除缺少文件头或偏移表的输入，完整一致性由 Cubism Core 检查。
  if (bytes.length < 256 || new TextDecoder().decode(bytes.subarray(0, 4)) !== "MOC3") {
    throw new Error("宠物模型文件损坏");
  }

  const encoder = new TextEncoder();

  const buffers: Record<string, ArrayBuffer> = {};

  for (const file of [
    refs.Physics,
    refs.Expressions[0].File,
    ...poses.map(pose => {
      return refs.Motions[pose][0].File;
    })
  ]) {
    const data = files[file];

    if (!(/^[\w.-]+\.json$/u).test(file) || !data) {
      throw new Error("宠物模型资源缺失");
    }

    buffers[file] = encoder.encode(JSON.stringify(data)).buffer;
  }

  const {
    buffer
  } = bytes;

  return {
    setting: encoder.encode(JSON.stringify(manifest)).buffer,
    moc: buffer instanceof ArrayBuffer && bytes.byteLength === buffer.byteLength
      ? buffer
      : new Uint8Array(bytes).buffer,
    files: buffers
  };
}
