import {
  existsSync,
  readFileSync
} from "node:fs";

/**
 * 校验导出参数并根据成长阶段计算画布尺寸。
 * @param argv 命令行参数，不包含运行时和脚本路径。
 * @returns 输出路径、尺寸和传给画布的序列化配方。
 */
export default function readRecipe(argv) {
  const args = [
    ...argv
  ];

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

  const poses = [
    "idle",
    "run",
    "pet",
    "feed",
    "play",
    "rest",
    "stretch"
  ];

  if (!Number.isSafeInteger(size) || size < 64 || size > 1024 || ![
    0,
    1,
    2
  ].includes(stage)
   || !Number.isFinite(time) || time < 0 || ![
    "left",
    "right"
  ].includes(facing)
   || !poses.includes(pose)
   || !parameters || typeof parameters !== "object" || Array.isArray(parameters)) {
    throw new Error("请检查导出尺寸、阶段、动作、朝向、时间或外观配置。");
  }

  const sizes = JSON.parse(readFileSync("conf/pets.json", "utf8")).stages.map(item => {
    return item.desktopSizePx;
  });

  const width = sheet ? Math.max(...sizes) * poses.length : size;

  const height = sheet ? sizes.reduce((total, pixels) => {
    return total + pixels;
  }, 0) : size;

  const request = JSON.stringify({
    sheet,
    sizes,
    width,
    height,
    poses,
    ...options,
    kind
  });

  return {
    output,
    width,
    height,
    request
  };
}
