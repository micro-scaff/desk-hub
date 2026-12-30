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
  onExtractText?: (image: Blob) => void;
}

export type { IEditorProps as default };
