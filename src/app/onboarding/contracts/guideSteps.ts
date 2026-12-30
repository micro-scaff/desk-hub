import type IHomePresentation from "./IHomePresentation";
import type TGuideStep from "./TGuideStep";

const updates: Record<string, TGuideStep[]> = {
  "1.2.0": [
    "companions"
  ]
};

/**
 * 按安装版本选择本地引导配置，跨版升级不累加旧版本的内容。
 * @param type 本轮引导类型。
 * @param version 主进程读取的安装版本。
 * @returns 按播放顺序排列的步骤。
 */
export default function guideSteps(type: IHomePresentation["type"], version: string): TGuideStep[] {
  if (type === "update") {
    return updates[version] ?? [
      "update"
    ];
  }

  return [
    "welcome",
    "capture",
    "shortcuts",
    "search",
    "workspace",
    "pets"
  ];
}
