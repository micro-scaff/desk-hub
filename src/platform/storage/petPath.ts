/**
 * 当前宠物存档相对于用户数据根目录的路径段，读写与应用重置共用。
 */
const petPath = [
  "resources",
  "pets",
  "v2",
  "home.json"
] as const;

export default petPath;
