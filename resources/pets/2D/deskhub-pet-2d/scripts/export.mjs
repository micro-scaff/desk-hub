/** 在 DeskHub 仓库根目录运行，使用当前版本渲染器导出一张透明 PNG。 */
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
  pathToFileURL
} from "node:url";

const [
  kind,
  output,
  recipe
] = process.argv.slice(2);

if (![
  "cat",
  "dog"
].includes(kind) || !output?.toLowerCase().endsWith(".png") || process.argv.length > 5) {
  throw new Error("用法：node export.mjs cat|dog 输出路径.png [配方.json]");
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

const folder = resolve("src/modules/pets/avatars/procedural2d");

const request = JSON.stringify({
  ...options,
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
    resolveDir: folder,
    contents: `
      import preset from "./config/preset";
      import valid from "./config/valid";
      import poseFrame from "../../utils/poseFrame";
      import Painter from "./renderer/Painter";
      import drawPet from "./renderer/drawPet";

      const out = document.querySelector("pre");
      try {
        const data = RECIPE;
        const defaults = preset(data.kind);
        const input = {...data, scene:"garden", preview:true, parameters:{...defaults,...data.parameters}};
        if (!valid(input.parameters) || Object.keys(data.parameters).some(key=>!Object.hasOwn(defaults,key))) {
          throw new Error("外观参数不符合当前模块的规则");
        }
        const canvas = document.createElement("canvas");
        canvas.width = data.size;
        canvas.height = data.size;
        const frame = poseFrame(data.pose, data.time);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("无法创建 Canvas 2D 画布");
        drawPet(new Painter(context, input.parameters), input, frame, data.size);
        out.textContent = canvas.toDataURL("image/png");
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

  if (bytes.readUInt32BE(16) !== size || bytes.readUInt32BE(20) !== size) {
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
