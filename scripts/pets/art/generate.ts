import {
  createHash
} from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  join
} from "node:path";

import sources from "./sources.ts";

// 先开始记录依赖，再加载所有参与制图的业务代码。
const fingerprint = sources();

const {
  default: kinds
} = await import("@/modules/pets/species/kinds");

const {
  default: catalog
} = await import("@/modules/pets/species/catalog");

const {
  default: render
} = await import("./render.ts");

const assets = ".cache/pets";

const files = [
  "atlas.json",
  "texture.png",
  "fallback.webp",
  "preview.png",
  "avatar.png"
];

function digest(folder: string, key: string): string {
  const hash = createHash("sha256").update(key);

  for (const name of files) {
    hash.update(readFileSync(join(folder, name)));
  }

  return hash.digest("hex");
}

const requested = process.argv.slice(2);

for (const id of requested) {
  if (kinds.every(kind => {
    return kind !== id;
  })) {
    throw new Error(`未知宠物 ${id}，可选物种为 ${kinds.join("、")}`);
  }
}

mkdirSync(assets, {
  recursive: true
});

// 分支切换或下架宠物后，不让 Vite 把旧图集带进安装包。只清理由本脚本写过标记的资源。
if (requested.length === 0) {
  const entries = readdirSync(assets, {
    withFileTypes: true
  });

  for (const entry of entries) {
    const stamp = join(assets, `${entry.name}.sha256`);

    if (!entry.isDirectory() || Object.hasOwn(catalog, entry.name) || !existsSync(stamp)) {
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

const queue = kinds.filter(kind => {
  return requested.length === 0 || requested.includes(kind);
}).map(kind => {
  return {
    kind,
    key: fingerprint(kind, catalog)
  };
});

// 先为载入的源码计算指纹，再串行制图，避免同时持有多份大尺寸图集。
for (const {
  kind, key
} of queue) {
  const folder = join(assets, kind);

  const stamp = join(assets, `${kind}.sha256`);

  if (requested.length === 0 && existsSync(stamp) && files.every(name => {
    return existsSync(join(folder, name));
  }) && digest(folder, key) === readFileSync(stamp, "utf8")) {
    continue;
  }

  const temp = mkdtempSync(".cache/pet-art-");

  try {
    console.info(`生成宠物资源 ${kind}`);
    // eslint-disable-next-line no-await-in-loop -- 逐个释放图集及预览缓冲区。
    await render(kind, temp);
    writeFileSync(join(temp, "stamp"), digest(temp, key));
    mkdirSync(folder, {
      recursive: true
    });

    // 所有文件生成成功后才替换旧资源，最后写入校验值。
    for (const name of files) {
      renameSync(join(temp, name), join(folder, name));
    }

    renameSync(join(temp, "stamp"), stamp);
  } finally {
    rmSync(temp, {
      recursive: true,
      force: true
    });
  }
}
