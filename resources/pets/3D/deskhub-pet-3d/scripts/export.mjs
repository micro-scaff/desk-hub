/** 在 DeskHub 仓库根目录运行，使用当前版本渲染器导出透明 PNG 或多视图动作预览。 */
import {
  build
} from "esbuild";

import {
  execFileSync
} from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  join,
  resolve
} from "node:path";
import {
  fileURLToPath,
  pathToFileURL
} from "node:url";

const args = process.argv.slice(2);

const sheet = args.at(-1) === "--sheet";

if (sheet) {
  args.pop();
}

const [
  kind,
  output,
  recipe
] = args;

if (![
  "cat",
  "dog"
].includes(kind) || !output?.toLowerCase().endsWith(".png") || args.length > 3) {
  throw new Error("用法：node export.mjs cat|dog 输出路径.png [配方.json] [--sheet]");
}

if (existsSync(output)) {
  throw new Error("目标文件已存在，请使用新路径导出后对比。");
}

const settings = recipe ? JSON.parse(readFileSync(recipe, "utf8")) : {};

const options = {
  size: 512,
  pose: "idle",
  stage: 0,
  facing: "right",
  time: 0.16,
  parameters: {}
};

if (!settings || typeof settings !== "object" || Array.isArray(settings) || Object.keys(settings).some(key => {
  return !Object.hasOwn(options, key);
})) {
  throw new Error("配方须为 JSON 对象，仅支持 size、pose、stage、facing、time 和 parameters。");
}

Object.assign(options, settings);
const {
  size, pose, stage, facing, time, parameters
} = options;

if (!Number.isSafeInteger(size) || size < 64 || size > 1024 || ![
  0,
  1,
  2
].includes(stage)
 || !Number.isFinite(time) || time < 0 || ![
  "left",
  "right"
].includes(facing)
 || ![
   "idle",
   "run",
   "pet",
   "feed",
   "play",
   "rest",
   "stretch"
 ].includes(pose)
 || !parameters || typeof parameters !== "object" || Array.isArray(parameters)) {
  throw new Error("请检查导出尺寸、阶段、动作、朝向、时间或外观配置。");
}

const cell = sheet ? 224 : 0;

const request = JSON.stringify({
  ...options,
  cell,
  kind
});

const {
  outputFiles
} = await build({
  define: {
    RECIPE: request
  },
  write: false,
  bundle: true,
  alias: {
    "@": resolve("src")
  },
  stdin: {
    resolveDir: dirname(fileURLToPath(import.meta.url)),
    contents: `
      import capture from "./capture.mjs";
      const out = document.querySelector("pre");
      try {
        out.textContent = capture(RECIPE);
      } catch (error) {
        out.textContent = error.message;
      }
    `
  }
});

const chrome = process.env.CHROME_PATH || {
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  win32: join(process.env.PROGRAMFILES || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe")
}[process.platform] || "google-chrome";

const work = mkdtempSync(join(tmpdir(), "deskhub-pet-"));

try {
  const file = join(work, "render.html");

  writeFileSync(file, `<meta charset="utf-8"><pre></pre><script>${outputFiles[0].text}</script>`);

  const html = execFileSync(chrome, [
    "--headless",
    "--disable-background-networking",
    `--user-data-dir=${join(work, "profile")}`,
    "--dump-dom",
    pathToFileURL(file).href
  ], {
    encoding: "utf8",
    timeout: 60_000,
    maxBuffer: 24 * 1024 * 1024,
    stdio: [
      "ignore",
      "pipe",
      "pipe"
    ]
  });

  const result = html.match(/<pre>([^<]*)<\/pre>/u)?.[1];

  if (!result?.startsWith("data:image/png;base64,")) {
    throw new Error(result || "未得到图像，请检查 Chrome 和图形环境。");
  }

  // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- 项目的 Node 24 仍需使用 Buffer。
  const bytes = Buffer.from(result.slice(22), "base64");

  if (bytes.readUInt32BE(16) !== (sheet ? 6 * cell : size) || bytes.readUInt32BE(20) !== (sheet ? 3 * cell : size)) {
    throw new Error("渲染尺寸有误。");
  }

  mkdirSync(dirname(output), {
    recursive: true
  });
  writeFileSync(output, bytes, {
    flag: "wx"
  });
  console.info(resolve(output));
} finally {
  rmSync(work, {
    recursive: true,
    force: true,
    maxRetries: 3
  });
}
