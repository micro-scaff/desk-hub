/**
 * 截止时间包含日期及时分，未填写 Markdown 描述时可省略正文。
 */
interface ITask {
  id: string;
  title: string;
  description?: string;
  due: string;
  done: boolean;
}

export type { ITask as default };
