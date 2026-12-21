/** 在所有透视和旋转采样结束后，将灰度像素转成纯黑白。 */
export default function binarize({
  data
}: ImageData): void {
  for (let i = 0; i < data.length; i += 4) {
    const value = data[i] < 166 ? 0 : 255;

    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
  }
}
