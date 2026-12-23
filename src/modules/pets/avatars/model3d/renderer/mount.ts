import {
  Scene,
  WebGLRenderer
} from "three";

import t from "@/i18";

import type useAvatarCanvas from "../../../hooks/useAvatarCanvas";
import valid from "../config/valid";
import preset from "../config/preset";
import createPet from "../generation/createPet";
import createCamera from "./createCamera";

/**
 * 获取 WebGL 2 上下文并建立固定比例相机。上下文中断后交由宿主降级。
 * @param canvas 当前宠物画布。
 * @param fail 上报不可恢复的渲染故障。
 * @returns 实例绘制和资源释放接口。
 */
const mount: Parameters<typeof useAvatarCanvas>[1] = (canvas, fail) => {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power"
  });

  if (!context) {
    throw new Error(t("pets:avatarArt_webgl"));
  }

  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true
  });

  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    console.error(gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));

    throw new Error(t("pets:avatarArt_webgl"));
  };

  const camera = createCamera();

  const scene = new Scene();

  let pet: ReturnType<typeof createPet> | undefined;

  let signature = "";

  let currentSize = 0;

  const lost = (): void => {
    fail(t("pets:avatarArt_lost"));
  };

  canvas.addEventListener("webglcontextlost", lost);

  const remove = (): void => {
    if (!pet) {
      return;
    }

    scene.remove(pet.root);
    pet.root.dispose();
    pet = undefined;
  };

  return {
    paint: (input, motion, size) => {
      if (context.isContextLost()) {
        throw new Error(t("pets:avatarArt_lost"));
      }

      const model = input.parameters ?? preset(input.kind);

      if (!valid(model)) {
        throw new Error(t("pets:avatarArt_bad"));
      }

      const next = JSON.stringify({
        ...model,
        angle: 0,
        kind: input.kind
      });

      if (!pet || next !== signature) {
        remove();
        pet = createPet(model, input.kind === "cat");
        scene.add(pet.root);
        signature = next;
      }

      if (currentSize !== size) {
        currentSize = size;
        renderer.setSize(size, size, false);
      }

      pet.pose(input, motion, model.angle);
      renderer.render(scene, camera);
    },
    dispose: () => {
      canvas.removeEventListener("webglcontextlost", lost);
      remove();
      scene.clear();
      renderer.dispose();

      // 开发模式下同一节点可能立即重新挂载，等节点移除后再主动释放上下文。
      queueMicrotask(() => {
        if (!canvas.isConnected) {
          renderer.forceContextLoss();
        }
      });
    }
  };
};

export default mount;
