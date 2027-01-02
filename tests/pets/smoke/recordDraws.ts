/** 统计单个宠物画布的绘制次数和首帧加载状态。 */
type TWebGl = WebGLRenderingContext | WebGL2RenderingContext;

type TTarget = {
  webgl: true;
  context: TWebGl;
} | {
  webgl: false;
  context: CanvasRenderingContext2D;
};

type TRecord = TTarget & {
  frames: number;
  draws: number;
  busy: boolean;
};

/**
 * 包装真实画布的绘制调用，对首帧加载状态和每帧提交次数分别计数。
 * @param canvas 当前宿主画布。
 * @param target 对应渲染引擎和原生上下文。
 * @param onFrame 本轮绘制完成时更新双宠合计帧数。
 * @returns 由后续绘制持续更新的单宠记录。
 */
export default function recordDraws(canvas: HTMLCanvasElement, target: TTarget, onFrame: () => void): TRecord {
  const record: TRecord = {
    ...target,
    draws: 0,
    frames: 0,
    busy: false
  };

  // 每轮同步提交计一帧，独立统计 drawElements 次数以验证网格合批。
  let pending = false;

  /**
   * 记录首帧加载状态和每次绘制调用，将同一轮同步绘制合并为一帧。
   * @returns {void} 无返回值。
   */
  function submit(): void {
    record.draws++;

    if (record.draws === 1) {
      record.busy = canvas.parentElement?.getAttribute("aria-busy") === "true";
    }

    if (!pending) {
      pending = true;
      queueMicrotask(() => {
        pending = false;
        onFrame();
        record.frames++;
      });
    }
  }

  /**
   * 为指定的 WebGL 或二维画布绘制方法添加统计。
   * @param draw 需要观察的原生绘制方法。
   * @returns 保留原调用签名的代理方法。
   */
  function observe<T extends(...args: never[]) => void>(draw: T): T {
    return new Proxy(draw, {

      /**
       * 在原生绘制成功后登记本次提交。
       * @param method 被调用的绘制方法。
       * @param receiver 当前画布的渲染上下文。
       * @param args 原始绘制参数。
       * @returns {void} 无返回值。
       */
      apply(method, receiver, args) {
        Reflect.apply(method, receiver, args);
        submit();
      }
    });
  }

  if (target.webgl) {
    target.context.drawElements = observe(target.context.drawElements);
  } else {

    // 旧画笔每帧清空画布，分层光栅化直接提交像素。
    target.context.clearRect = observe(target.context.clearRect);
    target.context.putImageData = observe(target.context.putImageData);
  }

  return record;
}
