/** 节假日成功查询间隔及网络错误后的重试间隔。 */
const holidayRefresh = {
  normal: 12 * 60 * 60 * 1000,
  retry: 5 * 60 * 1000,
  fresh(checked: number, duration: number): boolean {
    const elapsed = Date.now() - checked;

    // 系统时钟回拨时重新检查，避免错误时间戳长期阻止更新。
    return elapsed >= 0 && elapsed < duration;
  }
};

export default holidayRefresh;
