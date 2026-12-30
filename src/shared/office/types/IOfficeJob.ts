import type IOfficeItem from "./IOfficeItem";
import type IOfficeOptions from "./IOfficeOptions";
import type IDocumentTask from "./IDocumentTask";
import type TOfficeSource from "./TOfficeSource";

/**
 * 文档工作区共享的文件队列、导出参数及可取消任务。
 */
interface IOfficeJob extends IDocumentTask {
  source: TOfficeSource;
  images: boolean;
  items: IOfficeItem[];
  current?: IOfficeItem;
  options: IOfficeOptions;

  /**
   * 切换当前预览和编辑的文档。
   * @param index 目标文档在队列中的索引，从零开始。
   * @returns {void} 当前页码范围随所选文档切换。
   */
  select: (index: number) => void;

  /**
   * 按文档编号重排队列，省略的条目会从队列中移除。
   * @param order 要保留的文档编号，按目标顺序排列。
   * @returns {void} 原选中文档仍在队列时保持选中。
   */
  reorder: (order: string[]) => void;

  /**
   * 移除当前文档或清空整个导出队列。
   * @param all 为真时清空队列，省略时只移除当前文档。
   * @returns {void} 移除后将选中位置限制在剩余队列内。
   */
  remove: (all?: boolean) => void;

  /**
   * 修改当前文档的导出页码范围。
   * @param value 用户输入的选页表达式，留空表示全部页面。
   * @returns {void} 其他文档的选页范围保持不变。
   */
  range: (value: string) => void;

  /**
   * 更新批次共用的导出设置。
   * @param values 要修改的图片格式、尺寸、布局或保存方式。
   * @returns {void} 未指定的选项沿用当前值。
   */
  edit: (values: Partial<IOfficeOptions>) => void;

  /**
   * 按选择顺序导入文档，自动选中本批首个成功导入的文件。
   * @param files 本次要追加的本地文件。
   * @returns {Promise<void>} 导入结束后完成，单份失败时保留已经加入队列的文档。
   */
  add: (files: File[]) => Promise<void>;

  /**
   * 按当前队列顺序、各文档的选页和本批导出设置生成并保存结果。
   * @returns {Promise<void>} 导出结束后完成，保存状态由工作区显示。
   */
  save: () => Promise<void>;
}

export type { IOfficeJob as default };
