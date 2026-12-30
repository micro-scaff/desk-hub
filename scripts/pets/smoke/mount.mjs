/** 双宠复用同一对真实宿主，按实际时钟采样，不切换应用配置。 */
import {
  createElement
} from "react";

import {
  createRoot
} from "react-dom/client";

import AvatarHost from "@/modules/pets/integration/AvatarHost";
import schema from "@/shared/avatar/config";

const kinds = [
  "cat",
  "dog"
];

const root = createRoot(document.querySelector("#root"));

const ready = {
  cat: 0,
  dog: 0
};

const failed = new Set();

// 猫使用预览时钟，狗模拟桌面上较慢的散步路线。
const gait = {
  period: 960,
  reads: 0,
  phase() {
    gait.reads++;

    return performance.now() * 2 * Math.PI / gait.period;
  }
};

const preference = Object.assign(new EventTarget(), {
  matches: false
});

const matchMedia = window.matchMedia.bind(window);

Object.assign(window, {
  matchMedia: query => {
    return query.includes("prefers-reduced-motion") ? preference : matchMedia(query);
  }
});

function render(pose = "idle", facing = "right", draft = false) {
  root.render(kinds.map(kind => {
    const selection = draft ? {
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
      stage: draft ? 2 : Number(pose === "run"),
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

export default {
  kinds,
  root,
  ready,
  gait,
  failed,
  preference,
  render
};
