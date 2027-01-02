/** 脱离应用代码和配置，从宠物原稿重建资源，检查独立类型、庭院和桌面入口。 */
import assert from "node:assert/strict";
import {
  execFileSync
} from "node:child_process";
import {
  cpSync,
  globSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join,
  relative,
  resolve
} from "node:path";

import bundle from "./bundle.ts";
import checkCatLayers from "./checkCatLayers.ts";

const [
  mode,
  output
] = process.argv.slice(2);

if ((mode !== undefined && mode !== "--smoke") || process.argv.length > 4) {
  throw new Error("隔离验证仅接受 --smoke [截图目录]");
}

const source = resolve("src/modules/pets");

const root = mkdtempSync(join(tmpdir(), "pets-isolated-"));

const pets = join(root, "src/modules/pets");

const layers = join(root, "cat-layers");

/**
 * 从模块外启动子进程，避免继承额外的猫咪分件导出路径。
 * @param args 传给 Node 的入口及参数。
 * @returns {void} 无返回值。
 */
function run(...args: string[]): void {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CAT_LAYER_DIR: layers
  };

  delete env.NODE_PATH;
  execFileSync(process.execPath, args, {
    cwd: root,
    env,
    stdio: "inherit"
  });
}

/**
 * 从目录实际内容枚举每龄图集、展示图和头像。猫咪分件在临时目录单独校验。
 * @param cwd 原模块或隔离副本目录。
 * @returns 各文件的相对路径。
 */
function artwork(cwd: string): string[] {
  return globSync("model/*/assets/*/{atlas/*,original/{art,avatar}.webp}", {
    cwd
  });
}

/**
 * 仅保留制图输入。猫咪的三张展示图也是原稿，其余展示图由待机姿态生成。
 * @returns {void} 无返回值。
 */
function rebuild(): void {
  const expected = artwork(source);

  const generated = new Set(expected.filter(file => {
    return !(/^model\/cat\/assets\/[^/]+\/original\/art\.webp$/u).test(file.replaceAll("\\", "/"));
  }));

  cpSync(source, pets, {
    recursive: true,
    filter: file => {
      const path = relative(source, file);

      return !generated.has(path) && !(/^model\/cat\/assets\/[^/]+\/(?:layers|masks)$/u).test(path.replaceAll("\\", "/"));
    }
  });
  assert.equal(artwork(pets).length, expected.length - generated.size, "隔离目录中混入了已生成的素材");
  run(join(pets, "scripts/generate.ts"));
  assert.deepEqual(globSync("model/cat/assets/*/{layers,masks}", {
    cwd: pets
  }), [], "猫咪分件不应写回模型目录");

  const actual = artwork(pets);

  assert.deepEqual(new Set(actual), new Set(expected), "隔离重建的资源清单与模块不一致");

  for (const file of actual) {
    const reference = readFileSync(join(source, file));

    const fileData = readFileSync(join(pets, file));

    assert.ok(reference.equals(fileData), `隔离重建的资源内容不一致 ${file}`);
  }

  const models = globSync("model/*/art/generate.ts", {
    cwd: pets
  });

  assert.ok(models.length > 0, "缺少物种制图入口");
  assert.equal(actual.filter(file => {
    return file.endsWith("atlas.json");
  }).length, models.length * 3, "每种宠物应有三龄图集");
  console.info(`${models.length} 种宠物，${generated.size} 个生成文件和 ${actual.length - generated.size} 张原稿共 ${actual.length} 项逐字节一致`);
}

/**
 * 使用临时配置检查整个宠物目录，不继承宿主的类型声明、路径映射和基础配置。
 * @returns {void} 无返回值。
 */
function typecheck(): void {
  const config = {
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "Bundler",
      jsx: "react-jsx",
      lib: [
        "ES2023",
        "DOM",
        "DOM.Iterable"
      ],
      types: [
        "node",
        "vite/client"
      ],
      resolveJsonModule: true,
      allowImportingTsExtensions: true,
      skipLibCheck: true,
      strict: true,
      noEmit: true
    },
    include: [
      "src/modules/pets"
    ]
  };

  writeFileSync(join(root, "tsconfig.json"), JSON.stringify(config));
  run("node_modules/typescript/bin/tsc", "--project", "tsconfig.json");
  console.info("宠物模块独立类型检查通过");
}

try {
  symlinkSync(resolve("node_modules"), join(root, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  rebuild();
  await checkCatLayers(layers);
  typecheck();
  await bundle(root, pets);

  if (mode === "--smoke") {
    cpSync("tests/pets/package.json", join(root, "tests/pets/package.json"));
    cpSync("tests/pets/smoke", join(root, "tests/pets/smoke"), {
      recursive: true
    });
    run("--import", "./src/modules/pets/scripts/register.mts", "tests/pets/smoke/run.ts", ...output ? [
      resolve(output)
    ] : []);
  }
} finally {
  rmSync(root, {
    recursive: true,
    force: true
  });
}
