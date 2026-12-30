import type {
  IOfficeOutput
} from "../types";
import renderImages from "./renderImages";

/**
 * 将排版后的文档按选页渲染为单页图片或长图，并交由导出队列保存。
 */
const imageOutput: IOfficeOutput = {
  kind: "images",

  /**
   * 使用同一个 PDF 解析任务渲染当前文档的全部选页。
   * @param item 包含可渲染 PDF 文件的队列条目。
   * @param pages 按输出顺序排列的页码，从一开始。
   * @param options 图片格式、长边大小和长图选项。
   * @param task 进度回调和取消信号。
   * @param emit 接收文件名后缀与编码后的图片字节。
   * @returns {Promise<void>} 全部图片交给输出队列后完成。
   */
  async render(item, pages, options, task, emit) {
    const {
      default: withPdf
    } = await import("@/shared/pdf/utils/withPdf");

    await withPdf(item.file, task.signal, pdf => {
      return renderImages(pdf, pages, options, task, emit);
    });
  }
};

export default imageOutput;
