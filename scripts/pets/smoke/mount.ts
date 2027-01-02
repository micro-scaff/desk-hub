/**
 * 双宠复用同一对真实宿主，按实际时钟采样，不切换应用配置。
 */
import {
  createElement
} from "react";

import {
  createRoot
} from "react-dom/client";

import AvatarHost from "@/modules/pets/integration/AvatarHost";
import type IAvatarSelection from "@/modules/pets/contracts/IAvatarSelection";
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import schema from "@/modules/pets/species/config";
import species from "@/modules/pets/species/kinds";

const offset = 2 * Number(new URLSearchParams(location.search).get("pair"));

// 奇数个物种时，最后一只与第一只配对，仍然验证双宠并行和分别释放。
const kinds = species.slice(offset, offset + 2);

if (kinds.length === 1) {
  kinds.push(species[0]);
}

if (kinds.length !== 2) {
  throw new Error("测试页需要两个有效物种");
}

const container = document.querySelector("#root");

if (!container) {
  throw new Error("缺少冒烟测试挂载节点");
}

const root = createRoot(container);

const ready = new Map<IAvatarProps["kind"], number>();

const failed = new Set<IAvatarProps["kind"]>();

// 第一只使用预览时钟，第二只模拟桌面上较慢的散步路线。
const gait = {
  period: 960,
  reads: 0,

  /**
   * 按真实时钟计算步态并记录渲染器的读取次数。
   * @returns 以弧度表示的当前步态相位。
   */
  phase(): number {
    gait.reads++;

    return performance.now() * 2 * Math.PI / gait.period;
  }
};

const preference = Object.assign(new EventTarget(), {
  matches: false
});

const matchMedia = window.matchMedia.bind(window);

Object.assign(window, {
  matchMedia: (query: string): MediaQueryList | typeof preference => {
    return query.includes("prefers-reduced-motion") ? preference : matchMedia(query);
  }
});

/**
 * 将两个宠物分别挂载到庭院和桌面测试区域。
 * @param pose 两个宿主共用的动作。
 * @param facing 宠物朝向。
 * @param draft 是否使用统一的外观草稿测试染色。
 * @param action 专项试播行走或翻滚。
 * @returns {void} 无返回值。
 */
function render(pose: IAvatarProps["pose"] = "idle", facing: IAvatarProps["facing"] = "right", draft = false, action?: "walk" | "roll"): void {
  root.render(kinds.map((kind, index) => {
    const selection: IAvatarSelection | undefined = draft ? {
      active: "procedural2d",
      configs: {
        procedural2d: {
          version: schema.version,

          // 不同物种的预设颜色不同。使用相同的灰蓝色草稿，方便从截图验证染色。
          parameters: {
            ...schema.defaults(kind, 2),
            base: "#85a8e2",
            ink: "#506cab",
            tip: "#638cca"
          }
        }
      }
    } : undefined;

    return createElement("div", {
      key: kind,
      id: kind
    }, createElement(AvatarHost, {
      kind,
      action,
      pose,
      facing,
      selection,
      scene: index === 0 ? "garden" : "desktop",
      stage: draft || action === "roll" ? 2 : (pose === "run" || action === "walk" ? 1 : 0),
      gait: pose === "run" && index === 1 ? gait : undefined,
      preview: true,
      onReady: () => {
        ready.set(kind, (ready.get(kind) ?? 0) + 1);
      },
      onError: message => {
        failed.add(kind);
        console.info(kind, message);
      }
    }));
  }));
}

/**
 * 共用测试挂载节点、动作输入和就绪记录，供页面脚本检查。
 */
const mount = {
  container,
  kinds,
  root,
  ready,
  gait,
  failed,
  preference,
  render
};

export default mount;
