/**
 * 让 PDF 和 Office 的单页预览共用文档生命周期，隐藏或换文件时释放解析器。
 */
import {
  useEffect,
  useMemo
} from "react";

import createPreviewDocument from "../utils/createPreviewDocument";

/**
 * 为当前文件创建惰性预览，切换页码时保持渲染入口不变。
 * @param file 当前 PDF 文件。
 * @param active 当前工具是否可见。
 * @returns 单页预览渲染函数。
 */
export default function usePreviewDocument(file: File, active: boolean): ReturnType<typeof createPreviewDocument>["render"] {
  const preview = useMemo(() => {
    return createPreviewDocument(file);
  }, [
    file
  ]);

  useEffect(() => {
    if (active) {
      return preview.close;
    }
  }, [
    preview,
    active
  ]);

  return preview.render;
}
