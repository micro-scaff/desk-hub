/** 生成可单独染色的明度层，白袜、眼白和毛尖高光不参与底色乘法。 */
import sharp from "sharp";

/**
 * 保留原始绒毛的细节，通过橘色彩度定位可染色的毛发。
 * @param image 透明纹理。
 * @returns 可染色的灰度毛发层。
 */
export default async function dye(image: sharp.Sharp): Promise<sharp.Sharp> {
  const {
    data, info
  } = await image.ensureAlpha().raw().toBuffer({
    resolveWithObject: true
  });

  for (let n = 0; n < data.length; n += 4) {
    const r = data[n];

    const g = data[n + 1];

    const b = data[n + 2];

    const weight = Math.min(1, Math.max(0, (r - b - 10) / 39)) * Math.min(1, Math.max(0, (g - b + 1) / 14));

    const luma = .24 * r + .67 * g + .09 * b;

    // 在肩髋渐入区提高覆盖率，避免半透明橙色边缘透过冷色毛发。
    const coverage = data[n + 3] / 255;

    data[n] = Math.round(luma);
    data[n + 1] = Math.round(luma);
    data[n + 2] = Math.round(luma);
    data[n + 3] = Math.round(255 * weight * coverage * (2 - coverage));
  }

  return sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4
    }
  });
}
