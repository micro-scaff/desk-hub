import modelCat from "../assets/3D/cat.png";
import modelDog from "../assets/3D/dog.png";
import cat from "../assets/2D/cat.png";
import dog from "../assets/2D/dog.png";
import photoCat from "../assets/图片/cat.png";
import photoDog from "../assets/图片/dog.png";
import registry from "./registry";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import type {
  TPetKind
} from "../types";

const previews: Record<IAvatarSelection["active"], Record<TPetKind, string>> = {
  procedural2d: {
    cat,
    dog
  },
  image: {
    cat: photoCat,
    dog: photoDog
  },
  model3d: {
    cat: modelCat,
    dog: modelDog
  }
};

/**
 * 返回目标形象自带的静态图，遇到无法识别的类型时使用默认预览。
 * @param type 已保存的形象类型。
 * @param kind 当前宠物身份。
 * @returns 随包预览资源地址。
 */
export default function resolveFallback(type: unknown, kind: TPetKind): string {
  return previews[registry.has(type) ? type : registry.defaultId][kind];
}
