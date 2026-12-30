/**
 * 截止时间使用本地日历时间。旧待办可以没有 Markdown 描述。
 */
interface ITask {
  id: string;
  title: string;
  description?: string;
  due: string;
  done: boolean;
}

export type { ITask as default };
