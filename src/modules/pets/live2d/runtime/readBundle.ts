import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import {
  loadMoc,
  parseMotion,
  parsePhysics,
  parseExpression
} from "mochi2d";

import poses from "../../animation/previewPoses";

interface IManifest {
  Version: number;
  FileReferences: {
    Moc: string;
    Textures: string[];
    Physics: string;
    Expressions: { File: string }[];
    Motions: Record<string, { File: string }[]>;
  };
}

type TMotion = ReturnType<typeof parseMotion>;

interface IBundle {
  model: ReturnType<typeof loadMoc>;
  motions: Record<string, TMotion>;
  physics: ReturnType<typeof parsePhysics>;
  happy: ReturnType<typeof parseExpression>;
}

function required<T>(value: T | undefined): T {
  if (!value) {
    throw new Error("宠物模型资源缺失");
  }

  return value;
}

/**
 * 在离线资源表内解析 model3 引用，不接受存档传来的路径。
 * @param kind 物种目录。
 * @param files 本地 JSON 文件映射。
 * @param bytes 已加载的 MOC3 二进制。
 * @returns 可在多个视图间共用的模型和动作数据。
 */
export default function readBundle(kind: IAvatarProps["kind"], files: Record<string, unknown>, bytes: Uint8Array): IBundle {
  const manifest = required(files[`${kind}.model3.json`]) as IManifest;

  const refs = manifest.FileReferences;

  if (manifest.Version !== 3 || refs.Moc !== `${kind}.moc3` || refs.Textures[0] !== "texture.png") {
    throw new Error("宠物模型引用错误");
  }

  const model = loadMoc(bytes);

  const motions: Record<string, TMotion> = {};

  for (const pose of poses) {
    const motion = parseMotion(required(files[refs.Motions[pose][0].File]));

    if (
      !Number.isFinite(motion.duration) ||
      motion.duration <= 0 ||
      motion.curves.length === 0 ||
      motion.curves.some(c => {
        return !model.parameters.ids.includes(c.id);
      })
    ) {
      throw new Error("宠物动作参数错误");
    }

    motions[pose] = motion;
  }

  return {
    model,
    motions,
    physics: parsePhysics(required(files[refs.Physics])),
    happy: parseExpression(required(files[refs.Expressions[0].File]))
  };
}
