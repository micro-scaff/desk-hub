/**
 * 根据本机引导记录与安装版本决定是否展示引导，确认后保存进度。
 */
import {
  randomUUID
} from "node:crypto";

import isNewerVersion from "@/app/main/updater/isNewerVersion";
import parseReleaseVersion from "@/app/main/updater/parseReleaseVersion";
import {
  readData,
  writeData
} from "@/platform/storage";

import {
  guideSteps
} from "../contracts";
import type {
  THomeContext
} from "../contracts";
import type IPendingPresentation from "./IPendingPresentation";

interface IProgress {
  welcomeCompleted: boolean;
  lastConfirmedVersion: string;
}

function readProgress(): IProgress | undefined {
  const value = readData("onboarding");

  if (value === null) {
    return;
  }

  if (typeof value !== "object" || !("welcomeCompleted" in value) ||
    typeof value.welcomeCompleted !== "boolean" || !("lastConfirmedVersion" in value)) {
    throw new Error("首页引导记录无效。");
  }

  return {
    welcomeCompleted: value.welcomeCompleted,
    lastConfirmedVersion: parseReleaseVersion(value.lastConfirmedVersion)
  };
}

/**
 * 根据本机确认记录选择首次或更新引导，调试重播不读写正式记录。
 * @param context 本次查询的触发场景。
 * @param version 主进程读取的已安装版本。
 * @returns 引导内容及相应的确认操作，同版或降级无需展示时返回空。
 */
export default function guideFor(context: THomeContext, version: string): IPendingPresentation | undefined {
  const replay = context === "replay";

  const previous = replay ? undefined : readProgress();

  const newer = !previous || isNewerVersion(previous.lastConfirmedVersion, version);

  if (previous?.welcomeCompleted && !newer) {
    return;
  }

  const type = previous?.welcomeCompleted ? "update" : "welcome";

  return {
    blockCapture: true,
    content: {
      id: randomUUID(),
      type,
      version,
      steps: guideSteps(type)
    },
    complete() {

      // 完成、跳过和主动关闭均表示用户确认了当前内容。
      if (!replay) {
        writeData("onboarding", {
          welcomeCompleted: true,
          lastConfirmedVersion: newer ? version : previous.lastConfirmedVersion
        });
      }
    }
  };
}
