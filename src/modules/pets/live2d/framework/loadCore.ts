const core: { loading?: Promise<void> } = {};

function inject(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");

    let poll = 0;

    const timeout = window.setTimeout(fail, 10_000);

    function fail(): void {
      window.clearTimeout(timeout);
      window.clearTimeout(poll);
      script.removeEventListener("load", check);
      script.remove();
      reject(new Error("Cubism Core 初始化失败"));
    }

    // 经典脚本执行后，全局对象已定义，内嵌的 WebAssembly 可能还在初始化。
    function check(): void {
      try {
        if (Live2DCubismCore.Version.csmGetVersion() > 0) {
          window.clearTimeout(timeout);
          script.remove();
          resolve();

          return;
        }
      } catch {

        // Core 在 WebAssembly 就绪前调用版本查询会抛错。
      }

      poll = window.setTimeout(check, 16);
    }

    script.src = new URL("cubism/Core/live2dcubismcore.min.js", document.baseURI).href;
    script.addEventListener("load", check);
    script.addEventListener("error", fail);
    document.head.append(script);
  });
}

/**
 * 同一窗口的宠物共用 Core，等待它就绪后才能导入引用全局枚举的 Framework。
 * @returns 首次或并发加载的就绪通知，失败后允许下次挂载重试。
 */
export default function loadCore(): Promise<void> {
  core.loading ??= inject().catch(error => {
    core.loading = undefined;

    throw error;
  });

  return core.loading;
}
