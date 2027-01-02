/** 调度物种自己的制图入口，普通构建只补齐缺少的资源。 */
import {
  execFileSync
} from "node:child_process";
import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";

import catalog from "@/modules/pets/species/catalog";
import kinds from "@/modules/pets/species/kinds";

const requested = process.argv.slice(2);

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

  const root = join("src/modules/pets/model", pet.skeleton);

  const complete = pet.atlasStages.every(stage => {
    const assets = join(root, "assets", stage);

    const folder = join(assets, "atlas");

    return existsSync(join(folder, "atlas.json")) && existsSync(join(folder, "texture.webp"))
      && existsSync(join(assets, "original", "art.webp"))
      && (kind === "cat" || (existsSync(join(folder, "fallback.webp")) && existsSync(join(assets, "original", "avatar.webp"))));
  });

  if (requested.length > 0 || !complete) {
    console.info(`生成独立模型资源 ${kind}`);
    execFileSync(process.execPath, [
      join(root, "art", "generate.mjs")
    ], {
      stdio: "inherit"
    });
  }
}
