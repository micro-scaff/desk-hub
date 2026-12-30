import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import assert from "./assert";
import mount from "./mount";
import probe from "./probe";

const {
  kinds, ready
} = mount;

const sleep = (ms: number): Promise<void> => {
  return new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });
};

async function waitFor(test: () => boolean, reason: string, limit = 12_000): Promise<void> {
  const deadline = performance.now() + limit;

  while (!test()) {
    assert(performance.now() < deadline, reason);
    // eslint-disable-next-line no-await-in-loop -- 同一段渲染依序检查到达条件或超时。
    await sleep(25);
  }
}

function hostState(kind: IAvatarProps["kind"], busy: boolean): boolean {
  const cell = document.querySelector(`#${kind}`);

  const host = cell?.querySelector("[aria-busy]");

  return !!cell && host?.getAttribute("aria-busy") === String(busy) && !host.querySelector("img") &&
    host.clientWidth > 0 && host.clientWidth === cell.clientWidth && host.clientHeight === cell.clientHeight;
}

function both(webgl: boolean): boolean {
  return kinds.every(kind => {
    const record = probe.read(kind);

    return ready[kind] > 0 && record?.webgl === webgl && record.frames > 0 && hostState(kind, false);
  });
}

function context(kind: IAvatarProps["kind"]): WebGLRenderingContext | WebGL2RenderingContext {
  const record = probe.read(kind);

  assert(record?.webgl, `${kind} 没有活动的 WebGL 上下文`);

  return record.context;
}

/** 动作采样和故障模拟共用的轮询、宿主状态及绘制断言。 */
const checks = {
  sleep,
  waitFor,
  hostState,
  both,
  context
};

export default checks;
