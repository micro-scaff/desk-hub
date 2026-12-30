import type {
  TAnnotation
} from "../../utils/drawing";

/**
 * 主窗口与取屏浮层的编辑模式、初始内容和可选工具。
 */
interface IEditorProps {
  initialMarks?: TAnnotation[];
  source: string;
  active?: boolean;
  overlay?: boolean;
  long?: boolean;
  controls?: React.ReactNode;

  /**
   * 将编辑后的选区交给应用提取文字。
   * @param image 待识别的图像数据。
   * @returns {void} 无返回值。
   */
  onExtractText?: (image: Blob) => void;
}

export type { IEditorProps as default };
