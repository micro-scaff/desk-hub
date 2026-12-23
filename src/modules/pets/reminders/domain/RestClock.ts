import policy from "./policy";

/**
 * 只在内存记录本轮经过时长和最后一次空闲读数。运行中采用单调时钟，
 * 休眠时同时检查系统经过时间，兼容休眠期间暂停单调时钟的设备。
 */
class RestClock {
  private previous?: number;

  private elapsed = 0;

  private idle = 0;

  private pending = false;

  private target = policy.workMs;

  private sleeping?: number;

  private started = false;

  /**
   * 当前这一轮是否还能延后一次。
   * @returns 首次邀请时为真。
   */
  get later(): boolean {
    return this.target === policy.workMs;
  }

  /**
   * 判断能否继续展示已出现的气泡。
   * @returns 当前这一轮是否仍有效。
   */
  get due(): boolean {
    return this.pending;
  }

  /**
   * 清除上一轮的所有计时与选择。
   * @returns {void} 无返回值。
   */
  reset(): void {
    this.elapsed = 0;
    this.target = policy.workMs;
    this.previous = undefined;
    this.pending = false;
    this.started = false;
  }

  /**
   * 采样并判断用户是否适合收到新的邀请。
   * @param now 单调时钟毫秒。
   * @param idle 系统空闲毫秒数。
   * @returns 已达阈值且最近一分钟有过操作。
   */
  sample(now: number, idle: number): boolean {
    if (idle >= policy.resetMs) {
      this.reset();
    }

    const delta = this.previous === undefined ? 0 : Math.max(0, now - this.previous);

    if (this.started) {
      this.elapsed += delta;
    } else if (idle < 1000 || (this.previous !== undefined && idle < this.idle)) {
      this.started = true;
    }

    this.previous = now;
    this.idle = idle;
    this.pending = this.elapsed >= this.target;

    return this.pending && idle < 60_000;
  }

  /**
   * 锁屏或休眠时暂停累计。
   * @param wall 系统时间戳。
   * @returns {void} 无返回值。
   */
  pause(wall: number): void {
    this.sleeping ??= wall;
  }

  /**
   * 休眠时间只参与离开判定，不增加工作时长。
   * @param wall 系统时间戳。
   * @returns {void} 无返回值。
   */
  resume(wall: number): void {
    if (this.sleeping === undefined) {
      return;
    }

    if (wall - this.sleeping + this.idle >= policy.resetMs) {
      this.reset();
    }

    this.sleeping = undefined;
    this.previous = undefined;
  }

  /**
   * 用户关闭、超时或接受时结束本轮，首次允许选择延后。
   * @param later 是否希望稍后再提示。
   * @returns {void} 无返回值。
   */
  decide(later: boolean): void {
    this.target = later && this.later ? this.elapsed + policy.laterMs : Infinity;
    this.pending = false;
  }
}

export default RestClock;
