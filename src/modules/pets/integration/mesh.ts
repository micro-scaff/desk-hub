import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

interface IMesh {
  texture: string;
  vertices: Float32Array;
  indices: Uint16Array;
  advance: (input: IAvatarProps, delta: number) => void;
}

// 备用清单编入独立模块。即使主渲染器取不到外部 JSON 也能打开静态头像和降级动画。
const manifests = import.meta.glob("./*/atlas.json", {
  base: "../../../../.cache/pets",
  import: "default"
});

const textures = import.meta.glob<string>("./*/fallback.webp", {
  base: "../../../../.cache/pets",
  query: "?url&no-inline",
  import: "default",
  eager: true
});

/**
 * 向兼容渲染和头像提供相同的离线网格，不创建 PixiJS 会话。
 * @param kind 物种标识。
 * @returns 轻量图集、网格缓冲区和独立动作时钟。
 */
export default async function mesh(kind: IAvatarProps["kind"]): Promise<IMesh> {
  const path = `./${kind}/`;

  const [
    atlas,
    {
      default: createRig
    },
    {
      default: actor
    }
  ] = await Promise.all([
    manifests[`${path}atlas.json`](),
    import("../model/rig/createRig"),
    import("../animation/actor")
  ]);

  const rig = createRig(kind, atlas);

  const motion = actor();

  return {
    texture: textures[`${path}fallback.webp`],
    vertices: rig.vertices,
    indices: rig.indices,
    advance(props, delta) {
      rig.update(motion.advance(props, delta), props.parameters, props.facing === "left");
    }
  };
}
