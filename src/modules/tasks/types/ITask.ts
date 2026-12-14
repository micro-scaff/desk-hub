/** 截止时间使用本地日历时间，与原生日期时间输入框保持一致。 */
interface ITask {
  id: string;
  title: string;
  due: string;
  done: boolean;
}

export type { ITask as default };
