/** 把两张同尺寸的透明四格原画装配成 DeskHub 需要的四列两行图集。 */
import sharp from "sharp";

import {
  writeFile
} from "node:fs/promises";

const [
  mode,
  cat,
  dog,
  output
] = process.argv.slice(2);

if (![
  "poses",
  "walk",
  "run"
].includes(mode) || !cat || !dog || !output?.endsWith(".webp")) {
  throw new Error("用法：node pack.mjs poses|walk|run 猫.png 狗.png 新图集.webp");
}

const alpha = 10;

/** 在中线附近寻找连续透明的间隙，避免行列切口经过耳尖、胡须或尾巴。 */
function split(counts) {
  const size = counts.length;

  let length = 0;

  let widest = 0;

  let center;

  for (let n = Math.floor(size * 0.42); n < size * 0.58; n++) {
    length = counts[n] > 0 ? 0 : length + 1;

    if (length > widest) {
      center = n + 1 - Math.floor(length / 2);
      widest = length;
    }
  }

  if (!center || widest < 5) {
    throw new Error("四格之间缺少透明间隙，请检查是否有底色、重叠或串帧。");
  }

  return center;
}

async function readSheet(path) {
  const input = sharp(path, {
    limitInputPixels: 4096 ** 2
  });

  const meta = await input.metadata();

  if (!meta.hasAlpha || meta.width !== meta.height || meta.width < 960 || meta.pages > 1) {
    throw new Error(`${path} 需要至少 960 像素见方的单帧透明原画。`);
  }

  const plane = await input.extractChannel("alpha").raw().toBuffer();

  const side = meta.width;

  const columns = new Uint32Array(side);

  const rows = new Uint32Array(side);

  for (const [
    i,
    element
  ] of plane.entries()) {
    if (element < alpha) {
      continue;
    }

    columns[i % side]++;
    rows[Math.floor(i / side)]++;
  }

  const cx = split(columns);

  const cy = split(rows);

  const frames = Array.from({
    length: 4
  }, () => {
    return {
      left: side,
      top: side,
      right: 0,
      bottom: 0
    };
  });

  for (const [
    i,
    element
  ] of plane.entries()) {
    if (element < alpha) {
      continue;
    }

    const x = i % side;

    const y = Math.floor(i / side);

    const box = frames[Number(x >= cx) + 2 * Number(y >= cy)];

    box.left = Math.min(box.left, x);
    box.top = Math.min(box.top, y);
    box.right = Math.max(box.right, x);
    box.bottom = Math.max(box.bottom, y);
  }

  for (const box of frames) {
    if (box.right - box.left < side / 6 || box.bottom - box.top < side / 6
      || Math.min(box.top, box.left, side - box.right - 1, side - box.bottom - 1) < 2) {
      throw new Error(`${path} 存在空格、异常小的角色或碰到外沿的内容，请重新检查原画。`);
    }
  }

  return {
    side,
    path,
    frames
  };
}

const sheets = await Promise.all([
  readSheet(cat),
  readSheet(dog)
]);

if (sheets[0].side !== sheets[1].side) {
  throw new Error("猫、狗原画必须采用同一画布规格。");
}

// 使用相同像素比例装配，保留腾空、落地与蜷卧的相对尺寸和全部毛边。
const tile = Math.ceil(sheets[0].side / 64) * 32;

const layers = await Promise.all(sheets.flatMap((sheet, row) => {
  return sheet.frames.map(async (box, col) => {
    const width = box.right - box.left + 5;

    const height = box.bottom - box.top + 5;

    const air = mode === "run" && col === 0 ? 0.1 : 0;

    const baseline = Math.round(tile * (0.975 - air));

    if (width > tile - 8 || height > baseline - 4) {
      throw new Error(`第 ${row + 1} 行第 ${col + 1} 格的原画留白不足。`);
    }

    const input = await sharp(sheet.path).extract({
      left: box.left - 2,
      top: box.top - 2,
      width,
      height
    }).png().toBuffer();

    return {
      input,
      left: col * tile + Math.floor((tile - width) / 2),
      top: row * tile + baseline - height
    };
  });
}));

const data = await sharp({
  create: {
    width: tile * 4,
    height: tile * 2,
    channels: 4,
    background: "#00000000"
  }
}).composite(layers).webp({
  quality: 94,
  alphaQuality: 100,
  effort: 6,
  smartSubsample: true
}).toBuffer();

await writeFile(output, data, {
  flag: "wx"
});
console.info(`已装配 ${output}，每格 ${tile} × ${tile} 像素。`);
