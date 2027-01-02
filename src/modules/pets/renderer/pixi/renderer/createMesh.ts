/** 将宠物的交错顶点和可变绘制顺序绑定到同一张 Pixi 网格。 */
import {
  Buffer as MeshBuffer,
  BufferUsage,
  Geometry,
  GlProgram,
  ImageSource,
  Mesh,
  Shader,
  Texture
} from "pixi.js";
import "pixi.js/mesh";

interface IModel {
  mesh: Mesh<Geometry, Shader>;
  shader: Shader;
}

const vertex = `
  in vec2 aPosition;
  in vec2 aUV;
  in vec4 aTint;
  out vec2 vUV;
  out vec4 vTint;

  void main() {
    vec2 clip = (aPosition - vec2(128.0)) * vec2(1.0, -1.0) / 128.0;
    gl_Position = vec4(clip, 0.0, 1.0);
    vUV = aUV;
    vTint = aTint;
  }
`;

// 图集在上传时预乘透明度，换色后仍需限制毛尖的最大亮度。
const fragment = `
  uniform sampler2D uAtlas;
  in vec2 vUV;
  in vec4 vTint;
  out vec4 finalColor;

  void main() {
    vec4 pixel = texture(uAtlas, vUV);
    vec3 rgb = min(pixel.rgb * vTint.rgb, vec3(pixel.a));
    finalColor = vec4(rgb, pixel.a) * vTint.a;
  }
`;

/**
 * 将所有图层合为一张网格，保留图层顺序和局部毛色。
 * @param image 预先解码的透明图集。
 * @param vertices 按位置、图集坐标、颜色交错存放的顶点。
 * @param indices 原位调整遮挡次序的三角形索引。
 * @returns 当前视图独占的网格、着色器和纹理。
 */
export default function createMesh(
    image: HTMLImageElement,
    vertices: Float32Array<ArrayBuffer>,
    indices: Uint16Array<ArrayBuffer>
): IModel {
  const buffer = new MeshBuffer({
    data: vertices,
    usage: BufferUsage.VERTEX | BufferUsage.COPY_DST
  });

  const geometry = new Geometry({
    attributes: {
      aPosition: {
        buffer,
        format: "float32x2",
        stride: 32,
        offset: 0
      },
      aUV: {
        buffer,
        format: "float32x2",
        stride: 32,
        offset: 8
      },
      aTint: {
        buffer,
        format: "float32x4",
        stride: 32,
        offset: 16
      }
    },
    indexBuffer: new MeshBuffer({
      data: indices,
      usage: BufferUsage.INDEX | BufferUsage.COPY_DST
    })
  });

  const source = new ImageSource({
    resource: image,
    alphaMode: "premultiply-alpha-on-upload",
    autoGenerateMipmaps: true,
    scaleMode: "linear"
  });

  const shader = new Shader({
    glProgram: GlProgram.from({
      name: "pet",
      vertex,
      fragment,
      preferredFragmentPrecision: "highp"
    }),
    resources: {
      uAtlas: source
    }
  });

  const mesh = new Mesh({
    geometry,
    shader,
    texture: new Texture({
      source
    })
  });

  return {
    mesh,
    shader
  };
}
