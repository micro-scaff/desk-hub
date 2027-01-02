/** 调度物种自己的制图入口，普通构建只补齐缺少的资源。 */
import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";
import {
  fileURLToPath
} from "node:url";

import catalog from "../species/catalog";
import kinds from "../species/kinds";

const models = fileURLToPath(new URL("../model", import.meta.url));

/**
 * 校验所有物种 ID 后再开始制图，防止输入错误时只更新部分资源。
 * @param requested 指定重建的物种 ID，空列表仅补齐缺少的资源。
 * @param run 在独立进程中执行指定物种的 TypeScript 入口。
 * @returns {void} 无返回值。
 */
export default function prepare(requested: readonly string[], run: (entry: string) => void): void {
  for (const id of requested) {
    if (!Object.hasOwn(catalog, id)) {
      throw new Error(`未知宠物 ${id}，可选物种为 ${kinds.join("、")}`);
    }
  }

  for (const kind of kinds) {
    if (requested.length > 0 && !requested.includes(kind)) {
      continue;
    }

    const pet = catalog[kind];

    const root = join(models, pet.skeleton);

    const complete = pet.atlasStages.every(stage => {
      const assets = join(root, "assets", stage);

      const folder = join(assets, "atlas");

      return existsSync(join(folder, "atlas.json")) && existsSync(join(folder, "texture.webp"))
        && existsSync(join(assets, "original", "art.webp"))
        && (kind === "cat" || (existsSync(join(folder, "fallback.webp")) && existsSync(join(assets, "original", "avatar.webp"))));
    });

    if (requested.length > 0 || !complete) {
      console.info(`生成独立模型资源 ${kind}`);
      run(join(root, "art", "generate.ts"));
    }
  }
}
