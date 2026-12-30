const vertex = `
  attribute vec2 position;
  attribute vec2 uv;
  attribute vec4 tint;
  varying vec2 coord;
  varying vec4 color;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
    coord = uv;
    color = tint;
  }
`;

// 纹理与透明窗口都使用预乘颜色。提亮深色毛发时，颜色上限仍受像素覆盖率约束。
const fragment = `
  uniform sampler2D atlas;
  varying vec2 coord;
  varying vec4 color;
  void main() {
    vec4 texel = texture2D(atlas, coord);
    vec3 rgb = min(texel.rgb * color.rgb, vec3(texel.a));
    gl_FragColor = vec4(rgb, texel.a) * color.a;
  }
`;

/**
 * 使用两个 WebGL 版本共用的着色语言链接透明图集程序。
 * @param gl 当前宠物独占的绘制上下文。
 * @returns 已链接的程序，调用方在会话结束时释放。
 */
export default function linkProgram(gl: WebGLRenderingContext): WebGLProgram {
  const program = gl.createProgram();

  if (!program) {
    throw new Error("无法创建宠物着色程序");
  }

  const attach = (type: number, source: string, precision: string): void => {
    const shader = gl.createShader(type);

    if (!shader) {
      throw new Error("无法创建宠物着色器");
    }

    try {
      gl.shaderSource(shader, `precision ${precision} float;\n${source}`);
      gl.compileShader(shader);

      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) || "宠物着色器编译失败");
      }

      gl.attachShader(program, shader);
    } finally {
      gl.deleteShader(shader);
    }
  };

  try {
    const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ? "highp" : "mediump";

    attach(gl.VERTEX_SHADER, vertex, precision);
    attach(gl.FRAGMENT_SHADER, fragment, precision);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "宠物着色程序链接失败");
    }

    return program;
  } catch (error) {
    gl.deleteProgram(program);

    throw error;
  }
}
