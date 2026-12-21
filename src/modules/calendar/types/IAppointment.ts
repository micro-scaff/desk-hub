/** 日程日期以 YYYY-MM-DD 存储，切换系统时区后仍对应同一天。 */
interface IAppointment {
  id: string;
  date: string;
  title: string;

  /** 完整的 Markdown 原文，包含图片相对路径。旧记录无此字段，空字符串表示已清空。 */
  subtitle?: string;

  /** 全天日程用空字符串表示，其余时间采用 24 小时制 HH:mm。 */
  time: string;
}

export type { IAppointment as default };
