import {
  randomUUID
} from "node:crypto";
import {
  basename
} from "node:path";

import type {
  IRenamePreview,
  IRenameRule
} from "../types";
import {
  buildNames,
  inspectNames
} from "./files";
import type {
  IRenameFile
} from "./files";

interface IChange {
  names: string[];
  previous?: string[];
}

interface IPlan {
  preview: (rule: IRenameRule | "undo", reviewing: boolean) => Promise<IRenamePreview>;
  discard: () => void;
  take: (ticket: string) => IChange;
}

/**
 * 为本批次维护一次性提交凭据，取消或再次预览后使旧结果失效。
 * @param files 按预览顺序排列的源文件及其身份标识。
 * @param previous 上次提交前对应的文件名，缺省时不允许撤销。
 * @returns 生成预览、取消核对和凭据校验后取出计划的方法。
 */
export default function createRenamePlan(files: IRenameFile[], previous?: string[]): IPlan {
  let version = 0;

  let ready: (IChange & { ticket: string }) | undefined;

  const current = files.map(file => {
    return basename(file.path);
  });

  function discard(): void {
    version++;
    ready = undefined;
  }

  return {
    discard,
    async preview(rule, reviewing) {
      discard();
      const request = version;

      const names = rule === "undo" ? previous : buildNames(files, rule);

      if (!names) {
        throw new Error("没有可撤销的操作。");
      }

      const rows = await inspectNames(files, names, rule === "undo");

      const valid = reviewing && request === version && rows.every(row => {
        return !row.issue;
      }) && names.some((name, index) => {
        return name !== current[index];
      });

      if (valid) {
        const ticket = randomUUID();

        ready = {
          ticket,
          names,
          previous: rule === "undo" ? undefined : current
        };

        return {
          rows,
          ticket
        };
      }

      return {
        rows
      };
    },
    take(ticket) {
      if (!ready || ready.ticket !== ticket) {
        throw new Error("文件预览已失效，请重新核对。");
      }

      const plan = ready;

      discard();

      return plan;
    }
  };
}
