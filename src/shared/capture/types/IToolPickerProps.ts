import type {
  TDrawingTool,
  TAnnotation
} from "../utils/drawing";
import type IInk from "../utils/drawing/IInk";
import type IPreferences from "../utils/palette/IPreferences";
import type usePolyline from "../hooks/usePolyline";

/**
 * 标注工具选择器与属性面板共享的绘图偏好、对象状态和编辑操作。
 */
interface IToolPickerProps {
  polyline: ReturnType<typeof usePolyline>;
  tool: TDrawingTool;

  /**
   * 切换画板当前使用的标注工具。
   * @param tool 目标工具或遮挡素材。
   * @returns {void} 无返回值。
   */
  setTool: (tool: TDrawingTool) => void;

  /**
   * 向编辑器发送短时操作提示。
   * @param message 需要展示的提示文案。
   * @returns {void} 无返回值。
   */
  setNotice: (message: string) => void;
  kind: TDrawingTool | "watermark";
  ink: IInk;

  /**
   * 更新画笔或选中标注的部分样式。
   * @param patch 需要覆盖的样式字段。
   * @returns {void} 无返回值。
   */
  change: (patch: Partial<IInk>) => void;
  prefs: IPreferences;

  /**
   * 保存调色板、笔尖或画笔设置的局部改动。
   * @param patch 本次发生变化的绘图偏好。
   * @returns {void} 无返回值。
   */
  savePrefs: (patch: Partial<IPreferences>) => void;
  marks: TAnnotation[];
  objects: TAnnotation[];

  /**
   * 按标识更新当前选中的标注。
   * @param ids 选中的标注标识，空数组表示取消选择。
   * @returns {void} 无返回值。
   */
  choose: (ids: string[]) => void;

  /**
   * 用编辑后的标注集合替换当前画板内容。
   * @param marks 按绘制顺序排列的完整标注列表。
   * @returns {void} 无返回值。
   */
  replace: (marks: TAnnotation[]) => void;

  /**
   * 向画板提交一个新标注。
   * @param mark 已完成绘制的图形或水印。
   * @returns {void} 无返回值。
   */
  commit: (mark: TAnnotation) => void;

  /**
   * 在当前画板中复制所选标注。
   * @returns {void} 无返回值。
   */
  duplicate: () => void;

  /**
   * 从画板移除当前选中的标注。
   * @returns {void} 无返回值。
   */
  remove: () => void;
}

export type { IToolPickerProps as default };
