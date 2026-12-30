/**
 * 提取原始文件名中最后一个扩展名之前的部分。
 * @param file 用于生成导出名称的源文件。
 * @returns 去掉末尾扩展名的文件名，无扩展名时保留原名。
 */
export default function fileName(file: File): string {
  return file.name.replace(/\.[^.]+$/, "");
}
