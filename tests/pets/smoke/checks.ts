/** 检查双宠首帧、宿主布局和图形上下文状态。 */
import type IAvatarProps from "../../../src/modules/pets/types/avatar/IAvatarProps";
import assert from "./assert";
import mount from "./mount";
import probe from "./probe";

const {
  kinds, ready
} = mount;

/**
 * 为渲染与状态同步留出等待时间。
 * @param ms 等待的毫秒数。
 * @returns 指定时间后完成的任务。
 */
const sleep = (ms: number): Promise<void> => {
  return new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });
};

/**
 * 轮询渲染条件，超时时报告当前宿主结构。
 * @param test 判断页面是否达到预期状态的函数。
 * @param reason 超时失败时显示的原因。
 * @param limit 最长等待毫秒数。
 * @returns 条件成立后完成的任务。
 */
async function waitFor(test: () => boolean, reason: string, limit = 12_000): Promise<void> {
  const deadline = performance.now() + limit;

  while (!test()) {
    assert(performance.now() < deadline, reason);
    // eslint-disable-next-line no-await-in-loop -- 同一段渲染依序检查到达条件或超时。
    await sleep(25);
  }
}

/**
 * 核对宠物宿主是否占满容器、符合加载状态且没有残留占位图片。
 * @param kind 被检查的宠物种类。
 * @param busy 期望的加载状态。
 * @returns 宿主是否符合全部要求。
 */
function hostState(kind: IAvatarProps["kind"], busy: boolean): boolean {
  const cell = document.querySelector(`#${kind}`);

  const host = cell?.querySelector("[aria-busy]");

  return !!cell && host?.getAttribute("aria-busy") === String(busy) && !host.querySelector("img") &&
    host.clientWidth > 0 && host.clientWidth === cell.clientWidth && host.clientHeight === cell.clientHeight;
}

/**
 * 检查两个宠物是否都已按预期的渲染方式完成首帧。
 * @param webgl 是否期望使用 WebGL。
 * @returns 两个宿主是否都已就绪并完成绘制。
 */
function both(webgl: boolean): boolean {
  return kinds.every(kind => {
    const record = probe.read(kind);

    return ready.has(kind) && record?.webgl === webgl && record.frames > 0 && hostState(kind, false);
  });
}

/**
 * 读取指定宠物的 WebGL 上下文，尚未激活时中止测试。
 * @param kind 被检查的宠物种类。
 * @returns 当前画布使用的 WebGL 上下文。
 */
function context(kind: IAvatarProps["kind"]): WebGLRenderingContext | WebGL2RenderingContext {
  const record = probe.read(kind);

  assert(record?.webgl, `${kind} 没有活动的 WebGL 上下文`);

  return record.context;
}

/**
 * 动作采样和故障模拟共用的轮询、宿主状态及绘制断言。
 */
const checks = {
  sleep,
  waitFor,
  hostState,
  both,
  context
};

export default checks;
