/**
 * 桥接工具存档、剪贴板和图像处理请求。
 */
import {
  ipcRenderer
} from "electron";

import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 为各工具提供存档、图片读写、剪贴板和本地识别操作。
 */
const data = {

  /**
   * 读取指定工具的本地存档。
   * @param key 工具标识。
   * @returns 交由工具自行校验的原始存档数据。
   */
  readData: (key: TToolId): Promise<unknown> => {
    return ipcRenderer.invoke("data:read", key);
  },

  /**
   * 请求主进程保存指定工具的本地存档。
   * @param key 工具标识。
   * @param value 工具提交的存档内容。
   * @returns 存档写入完成的任务。
   */
  writeData: (key: TToolId, value: unknown): Promise<void> => {
    return ipcRenderer.invoke("data:write", key, value);
  },

  /**
   * 通过系统保存对话框导出图片。
   * @param bytes 编码后的图像字节。
   * @param format 用于命名和筛选的图片格式。
   * @returns 图片是否已保存，用户取消时返回 false。
   */
  saveImage: (bytes: Uint8Array, format: "png" | "jpg"): Promise<boolean> => {
    return ipcRenderer.invoke("image:save", bytes, format);
  },

  /**
   * 将图片交给主进程写入系统剪贴板。
   * @param bytes 可解码的图片字节。
   * @returns 剪贴板写入完成的任务。
   */
  copyImage: (bytes: Uint8Array): Promise<void> => {
    return ipcRenderer.invoke("image:copy", bytes);
  },

  /**
   * 读取系统剪贴板中的图片。
   * @returns 剪贴板图片字节，没有图片时返回 null。
   */
  pasteImage: (): Promise<Uint8Array | null> => {
    return ipcRenderer.invoke("image:paste");
  },

  /**
   * 将纯文本写入系统剪贴板。
   * @param text 待复制的文本。
   * @returns 剪贴板写入完成的任务。
   */
  copyText: (text: string): Promise<void> => {
    return ipcRenderer.invoke("text:copy", text);
  },

  /**
   * 请求本地文字识别服务处理图片。
   * @param bytes 待识别的图片字节。
   * @param source PDF 扫描页传入 pdf，独立图片识别省略。
   * @returns 图片中识别出的文字。
   */
  recognize: (bytes: Uint8Array, source?: "pdf"): Promise<string> => {
    return source === "pdf" ? ipcRenderer.invoke("ocr:recognize", bytes, source) : ipcRenderer.invoke("ocr:recognize", bytes);
  },

  /**
   * 请求本地人像分割服务去除图片背景。
   * @param bytes 包含人像的图片字节。
   * @returns 去除背景后的图片字节。
   */
  cutout: (bytes: Uint8Array): Promise<Uint8Array> => {
    return ipcRenderer.invoke("portrait:cutout", bytes);
  }
};

export default data;
