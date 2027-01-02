/** 记录测试期间每个 WebGL 上下文占用的资源。 */
type TWebGl = WebGLRenderingContext | WebGL2RenderingContext;

/**
 * 按上下文追踪资源的创建与销毁，上下文丢失时释放相应记录。
 * @param gl 宿主画布使用的 WebGL 上下文。
 * @param resources 仍存活的资源及其所属上下文。
 * @param failProgram 是否模拟程序创建失败。
 * @returns {void} 无返回值。
 */
export default function track(gl: TWebGl, resources: Map<object, TWebGl>, failProgram: () => boolean): void {

  /**
   * 在当前上下文中成对代理一类资源的创建与销毁方法。
   * @param type 原生方法名中的 WebGL 资源类型。
   * @param create 资源创建方法。
   * @param release 资源销毁方法。
   * @returns {void} 无返回值。
   */
  function watch<T extends object, A extends number[]>(type: string, create: (...args: A) => T | null, release: (resource: T | null) => void): void {
    Object.assign(gl, {

      /**
       * 模拟程序创建失败或登记新资源的所属上下文。
       * @param args 原生创建方法接收的参数。
       * @returns 创建成功的资源，失败时返回 null。
       */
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

      /**
       * 清除资源记录并调用原生销毁方法。
       * @param resource 待销毁的资源，允许传入 null。
       * @returns {void} 无返回值。
       */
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
