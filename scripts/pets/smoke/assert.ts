import mount from "./mount";

/**
 * 失败时附上当前宿主结构，成功时收窄可空上下文及扩展的类型。
 * @param ok 预期为真的条件。
 * @param reason 失败原因。
 */
export default function assert(ok: unknown, reason: string): asserts ok {
  if (!ok) {
    throw new Error(`${reason}，当前页面 ${mount.container.innerHTML}`);
  }
}
