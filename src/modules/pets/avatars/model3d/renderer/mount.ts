import {
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  WebGLRenderer
} from "three";

import t from "@/i18";

import type useAvatarCanvas from "../../../hooks/useAvatarCanvas";
import valid from "../config/valid";
import preset from "../config/preset";
import createPet from "../generation/createPet";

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

  const camera = new OrthographicCamera(-2.28, 2.28, 2.28, -2.28, 0.1, 30);

  const scene = new Scene();

  const key = new DirectionalLight(0xFF_F5_DF, 2.1);

  const fill = new HemisphereLight(0xFF_FB_FC, 0xFF_E5_DB, 1.86);

  const rim = new DirectionalLight(0xE7_F1_FF, 1.2);

  let pet: ReturnType<typeof createPet> | undefined;

  let signature = "";

  let currentSize = 0;

  camera.position.set(0, 3.1, 10);
  camera.lookAt(0, 2.03, 0);
  key.position.set(-4, 7, 5);
  rim.position.set(2, 2, -4);
  scene.add(key, fill, rim);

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
