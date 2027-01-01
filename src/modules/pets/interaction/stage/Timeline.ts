/** 统一回收一段演出安排的所有定时任务。 */
export default abstract class Timeline {
  private timers = new Set<number>();

  private end = 0;

  private exit?: number;

  protected stopped = false;

  /**
   * 所有已编排动作结束时交由场景回位。
   * @returns {void} 无返回值。
   */
  protected abstract finish(): void;

  /**
   * 在清场时统一取消任务。
   * @param delay 等待毫秒数。
   * @param task 要执行的任务。
   * @returns {void} 无返回值。
   */
  after(delay: number, task: () => void): void {
    if (this.stopped) {
      return;
    }

    if (!delay) {
      task();

      return;
    }

    const timer = window.setTimeout(() => {
      this.timers.delete(timer);
      task();
    }, delay);

    this.timers.add(timer);
  }

  /**
   * 保留到最晚一段动作结束，再平滑回到起点。
   * @param duration 至少还要持续的毫秒数。
   * @returns {void} 无返回值。
   */
  keep(duration: number): void {
    const until = performance.now() + duration;

    if (this.stopped || until <= this.end) {
      return;
    }

    this.end = until;
    window.clearTimeout(this.exit);
    this.exit = window.setTimeout(() => {
      this.finish();
    }, duration + 30);
  }

  /**
   * 同步取消待执行回调，避免打断后旧任务重新启动。
   * @returns {void} 无返回值。
   */
  protected dispose(): void {
    this.stopped = true;
    window.clearTimeout(this.exit);

    for (const timer of this.timers) {
      window.clearTimeout(timer);
    }

    this.timers.clear();
  }
}
