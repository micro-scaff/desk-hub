/** 双宠复用同一对真实宿主，按实际时钟采样，不切换应用配置。 */
import {
  createElement
} from "react";

import {
  createRoot
} from "react-dom/client";

import AvatarHost from "@/modules/pets/integration/AvatarHost";
import type IAvatarSelection from "@/modules/pets/contracts/IAvatarSelection";
import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import schema from "@/shared/avatar/config";

const kinds: IAvatarProps["kind"][] = [
  "cat",
  "dog"
];

const container = document.querySelector("#root");

if (!container) {
  throw new Error("缺少冒烟测试挂载节点");
}

const root = createRoot(container);

const ready = {
  cat: 0,
  dog: 0
};

const failed = new Set<IAvatarProps["kind"]>();

// 猫使用预览时钟，狗模拟桌面上较慢的散步路线。
const gait = {
  period: 960,
  reads: 0,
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

function render(pose: IAvatarProps["pose"] = "idle", facing: IAvatarProps["facing"] = "right", draft = false): void {
  root.render(kinds.map(kind => {
    const selection: IAvatarSelection | undefined = draft ? {
      active: "procedural2d",
      configs: {
        procedural2d: {
          version: schema.version,
          parameters: schema.defaults(kind, 2)
        }
      }
    } : undefined;

    return createElement("div", {
      key: kind,
      id: kind
    }, createElement(AvatarHost, {
      kind,
      pose,
      facing,
      selection,
      scene: kind === "cat" ? "garden" : "desktop",
      stage: draft ? 2 : (pose === "run" ? 1 : 0),
      gait: pose === "run" && kind === "dog" ? gait : undefined,
      preview: true,
      onReady: () => {
        ready[kind]++;
      },
      onError: message => {
        failed.add(kind);
        console.info(kind, message);
      }
    }));
  }));
}

/** 共用测试挂载节点、动作输入和就绪记录，供页面脚本检查。 */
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
