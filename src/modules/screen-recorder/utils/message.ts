import t from "@/i18";

/**
 * 查询录屏模块的界面文案。
 * @param key 资源键名。
 * @returns 当前语言的录屏文案。
 */
export default function message(key:string):string {
  return t(`recorder:${key}`);
}
