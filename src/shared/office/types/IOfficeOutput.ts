import type IOfficeItem from "./IOfficeItem";
import type IOfficeOptions from "./IOfficeOptions";
import type IOfficeTask from "./IOfficeTask";

/**
 * 单份文档的输出策略，可按页生成多个结果，统一由导出队列处理命名和写入。
 */
interface IOfficeOutput {
  kind: "pdf" | "images";

  /**
   * 生成单份文档的导出结果，每产生一个文件就交给队列处理。
   * @param item 包含可渲染 PDF 和原始文件名的队列条目。
   * @param pages 按导出顺序排列的源页码，从一开始。
   * @param options 当前批次使用的图片格式、尺寸、布局和保存方式。
   * @param task 处理文档时使用的取消信号和进度回调。
   * @param emit 接收文件名后缀和内容字节的异步回调。
   * @returns {Promise<void>} 当前文档的全部输出均被接收后完成。
   */
  render: (
    item: IOfficeItem,
    pages: number[],
    options: IOfficeOptions,
    task: IOfficeTask,
    emit: (suffix: string, bytes: Uint8Array) => Promise<void>
  ) => Promise<void>;
}

export type { IOfficeOutput as default };
