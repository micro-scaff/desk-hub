import {
  parse
} from "node:path";

import type {
  IRenameRule
} from "../../types";
import type IRenameFile from "./IRenameFile";

/**
 * 按字面量替换、前后缀及序号规则生成新名称，保留原扩展名。
 * @param files 按预览顺序排列的源文件。
 * @param rule 用户编辑的名称和编号规则。
 * @returns 与源文件一一对应的新文件名。
 */
export default function buildNames(files: IRenameFile[], rule: IRenameRule): string[] {
  const {
    base, prefix, suffix, numbered, start, digits, find, replacement
  } = rule;

  if ([
    base,
    prefix,
    suffix,
    start,
    digits,
    find,
    replacement
  ].some(value => {
    return typeof value !== "string" || value.length > 255;
  }) || typeof numbered !== "boolean") {
    throw new Error("命名规则无效，请检查输入长度。");
  }

  if (numbered && (!(/^\d{1,9}$/u).test(start) || !(/^[1-9]$/u).test(digits))) {
    throw new Error("起始序号请输入 0 至 999999999 的整数。");
  }

  return files.map((file, index) => {
    const {
      name, ext
    } = parse(file.path);

    const stem = base || (find ? name.replaceAll(find, () => {
      return replacement;
    }) : name);

    const number = numbered ? String(Number(start) + index).padStart(Number(digits), "0") : "";

    return prefix + stem + suffix + number + ext;
  });
}
