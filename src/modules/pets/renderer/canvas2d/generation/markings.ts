/** 根据毛色配置生成可重复的局部花纹。 */
import type ICoat from "../../avatar/types/ICoat";

/**
 * 用固定种子生成部件局部图案，路径坐标不受画布尺寸或当前动作影响。
 * @param coat 保存的生成参数。
 * @returns 脸、身、尾部对应的矢量路径。
 */
export default function markings(coat: ICoat): Record<"head" | "torso" | "tail", string> {
  let state = coat.seed;

  const offset = (): number => {
    state = (state * 9301 + 49_297) % 233_280;

    return Math.round(state / 233_280 * 16) - 8;
  };

  const shift = offset();

  const paths = {
    head: "",
    torso: "",
    tail: ""
  };

  switch (coat.pattern) {
    case "patch": {
      paths.head = `M-100 -85 H100 V35 Q18 7 ${shift + 10} -28 Q-19 12 -100 32 Z`;
      paths.torso = `M-80 -60 H${shift} Q-14 19 -80 26 Z`;
      paths.tail = "M-78 -57H80V18Q-23 10 -81 21Z";

      break;
    }
    case "stripes": {
      for (const n of [
        -1,
        0,
        1
      ]) {
        const x = n * 24 + shift;

        paths.head += `M${x - 10} -75 Q${x + n * 6} ${n === 0 ? 23 : -4} ${x + 9} -75Z`;
        paths.torso += `M${x - 11} -63 Q${x - 22} ${21 + offset()} ${x + 6} -63Z`;
        paths.tail += `M-78 ${n * 18} q22 1 41 -14 l21 6 q-35 21 -62 18Z`;
      }

      paths.head += "M-90 1 Q-30 0 -90 15Z M-90 20 Q-38 14 -90 32Z M90 1 Q44 1 90 16Z";

      break;
    }
    case "spots": {
      for (const n of [
        -1,
        0,
        1
      ]) {
        const x = 49 * n + shift;

        const y = -46 + offset();

        paths.head += `M${x} ${y} a17 15 0 1 1 -1 0Z`;
        paths.torso += `M${n * 27 - 10} ${offset()} a15 11 0 1 1 -1 0Z`;
        paths.tail += `M-44 ${n * 20} a9 7 0 1 1 -1 0Z`;
      }

      break;
    }
    default: {

      // 纯色不叠加花纹。
      break;
    }
  }

  return paths;
}
