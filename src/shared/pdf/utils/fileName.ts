export default function fileName(file: File): string {
  return file.name.replace(/\.[^.]+$/, "");
}
