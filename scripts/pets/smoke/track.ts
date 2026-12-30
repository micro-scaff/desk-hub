type TWebGl = WebGLRenderingContext | WebGL2RenderingContext;

/**
 * 按上下文追踪资源的创建与销毁，上下文丢失时释放相应记录。
 * @param gl 宿主画布使用的 WebGL 上下文。
 * @param resources 仍存活的资源及其所属上下文。
 * @param failProgram 是否模拟程序创建失败。
 * @returns {void} 无返回值。
 */
export default function track(gl: TWebGl, resources: Map<object, TWebGl>, failProgram: () => boolean): void {
  function watch<T extends object, A extends number[]>(type: string, create: (...args: A) => T | null, release: (resource: T | null) => void): void {
    Object.assign(gl, {
      [`create${type}`](...args: A): T | null {
        if (type === "Program" && failProgram()) {
          return null;
        }

        const resource = create.apply(gl, args);

        if (resource) {
          resources.set(resource, gl);
        }

        return resource;
      },
      [`delete${type}`](resource: T | null): void {
        if (resource) {
          resources.delete(resource);
        }

        release.call(gl, resource);
      }
    });
  }

  watch("Program", gl.createProgram, gl.deleteProgram);
  watch("Shader", gl.createShader, gl.deleteShader);
  watch("Texture", gl.createTexture, gl.deleteTexture);
  watch("Framebuffer", gl.createFramebuffer, gl.deleteFramebuffer);
  watch("Renderbuffer", gl.createRenderbuffer, gl.deleteRenderbuffer);
  watch("Buffer", gl.createBuffer, gl.deleteBuffer);

  if ("createVertexArray" in gl) {
    watch("VertexArray", gl.createVertexArray, gl.deleteVertexArray);
    watch("Sampler", gl.createSampler, gl.deleteSampler);
  }

  gl.canvas.addEventListener("webglcontextlost", () => {
    for (const [
      resource,
      owner
    ] of resources) {
      if (owner === gl) {
        resources.delete(resource);
      }
    }
  });
}
