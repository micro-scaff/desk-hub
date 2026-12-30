/**
 * 节假日数据的常规刷新间隔、失败重试间隔及缓存时效判断。
 */
const holidayRefresh = {
  normal: 12 * 60 * 60 * 1000,
  retry: 5 * 60 * 1000,

  /**
   * 判断上次查询是否仍在有效期内，系统时钟回拨时重新查询。
   * @param checked 上次查询的毫秒时间戳。
   * @param duration 有效时长，单位为毫秒。
   * @returns 是否可以沿用上次查询结果。
   */
  fresh(checked: number, duration: number): boolean {
    const elapsed = Date.now() - checked;

    // 系统时钟回拨时重新检查，避免错误时间戳长期阻止更新。
    return elapsed >= 0 && elapsed < duration;
  }
};

export default holidayRefresh;
