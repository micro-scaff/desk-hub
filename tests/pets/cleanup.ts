/** 清理已迁出模板管线的旧图集，保留未标记和非制图文件。 */
import {
  lstatSync,
  readdirSync,
  readFileSync,
  rmSync
} from "node:fs";
import {
  join
} from "node:path";

/**
 * 仅识别原制图工具写出的目录和校验标记，跳过其他缓存、链接和用户文件。
 * @param assets 模板图集缓存根目录。
 * @param kind 缓存目录名。
 * @param stamp 同名校验文件。
 * @returns 是否可以清理这个目录中的已知生成物。
 */
function generated(assets: string, kind: string, stamp: string): boolean {
  if (!(/^[a-z]+(?:-[a-z]+)*$/u).test(kind) || !lstatSync(stamp, {
    throwIfNoEntry: false
  })?.isFile() || !(/^[a-f0-9]{64}$/u).test(readFileSync(stamp, "utf8"))) {
    return false;
  }

  const manifest = join(assets, kind, "atlas.json");

  if (!lstatSync(manifest, {
    throwIfNoEntry: false
  })?.isFile()) {
    return false;
  }

  try {
    const atlas = JSON.parse(readFileSync(manifest, "utf8"));

    return atlas.kind === kind && atlas.size === 2048 && Array.isArray(atlas.layers);
  } catch {
    return false;
  }
}

/**
 * 仅删除有生成标记且清单匹配的已知文件，保留目录、其他缓存和未识别的内容。
 * @param assets 模板图集缓存根目录。
 * @param templates 当前仍需模板制图的物种。
 * @param files 制图工具管理的文件名。
 * @returns {void} 无返回值。
 */
export default function cleanup(assets: string, templates: ReadonlySet<string>, files: readonly string[]): void {
  const entries = readdirSync(assets, {
    withFileTypes: true
  });

  for (const entry of entries) {
    const stamp = join(assets, `${entry.name}.sha256`);

    if (!entry.isDirectory() || templates.has(entry.name) || !generated(assets, entry.name, stamp)) {
      continue;
    }

    for (const file of files) {
      rmSync(join(assets, entry.name, file), {
        force: true
      });
    }

    rmSync(stamp);
  }
}
